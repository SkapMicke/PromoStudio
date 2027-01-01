import base64
import io
import json
import os
import random
import re
import secrets
import threading
import traceback
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlparse

MODEL_DIR = Path(os.environ.get(
    "SDM_AI_MODEL_DIR",
    Path(os.environ.get("LOCALAPPDATA", ".")) / "SDM-PromoStudio" / "image-ai" / "models" / "sdxl-base-1.0",
))
MAX_REQUEST_BYTES = 16 * 1024 * 1024
ALLOWED_SIZES = {(1024, 1024), (896, 1152), (768, 1344), (1344, 768)}
PIPELINE = None
IMAGE_PIPELINE = None
PIPELINE_LOCK = threading.Lock()
GENERATION_LOCK = threading.Lock()


def load_pipelines():
    global PIPELINE
    if PIPELINE is not None:
        return PIPELINE
    if not (MODEL_DIR / "model_index.json").is_file():
        raise RuntimeError("The SDXL model is not installed. Run setup-local-image-ai.ps1 first.")

    import torch
    from diffusers import StableDiffusionXLImg2ImgPipeline, StableDiffusionXLPipeline

    if not torch.cuda.is_available():
        raise RuntimeError("CUDA is unavailable. The local image model needs a supported NVIDIA GPU.")
    torch.backends.cuda.matmul.allow_tf32 = True
    pipeline = StableDiffusionXLPipeline.from_pretrained(
        str(MODEL_DIR),
        torch_dtype=torch.float16,
        variant="fp16",
        use_safetensors=True,
        local_files_only=True,
    )
    pipeline.vae.enable_slicing()
    pipeline.enable_attention_slicing("auto")
    pipeline.enable_model_cpu_offload()
    PIPELINE = pipeline
    print("SDXL loaded on", torch.cuda.get_device_name(0), flush=True)
    return PIPELINE


def load_image_pipeline():
    global IMAGE_PIPELINE
    if IMAGE_PIPELINE is not None:
        return IMAGE_PIPELINE

    import torch
    from diffusers import StableDiffusionXLImg2ImgPipeline

    pipeline = StableDiffusionXLImg2ImgPipeline.from_pretrained(
        str(MODEL_DIR),
        torch_dtype=torch.float16,
        variant="fp16",
        use_safetensors=True,
        local_files_only=True,
    )
    pipeline.vae.enable_slicing()
    pipeline.enable_attention_slicing("auto")
    pipeline.enable_model_cpu_offload()
    IMAGE_PIPELINE = pipeline
    return IMAGE_PIPELINE


def preserve_detected_faces(source, generated):
    import cv2
    import numpy as np
    from PIL import Image, ImageDraw, ImageFilter

    cascade = cv2.CascadeClassifier(
        str(Path(cv2.data.haarcascades) / "haarcascade_frontalface_default.xml")
    )
    if cascade.empty():
        raise RuntimeError("The local face-preservation detector could not be loaded.")

    gray = cv2.cvtColor(np.asarray(source), cv2.COLOR_RGB2GRAY)
    faces = cascade.detectMultiScale(
        gray,
        scaleFactor=1.1,
        minNeighbors=5,
        minSize=(40, 40),
    )
    if len(faces) == 0:
        return generated

    mask = Image.new("L", source.size, 0)
    draw = ImageDraw.Draw(mask)
    for x, y, width, height in faces:
        left = max(0, int(x - width * 0.12))
        top = max(0, int(y - height * 0.08))
        right = min(source.width, int(x + width * 1.12))
        bottom = min(source.height, int(y + height * 1.15))
        draw.ellipse((left, top, right, bottom), fill=255)

    mask = mask.filter(ImageFilter.GaussianBlur(radius=max(5, int(min(source.size) * 0.012))))
    draw = ImageDraw.Draw(mask)
    for x, y, width, height in faces:
        draw.ellipse(
            (x + width * 0.04, y + height * 0.04, x + width * 0.96, y + height * 0.96),
            fill=255,
        )
    generated.paste(source, (0, 0), mask)
    return generated


def prompt_requests_snow(prompt):
    import unicodedata

    normalized = unicodedata.normalize("NFD", prompt).encode("ascii", "ignore").decode("ascii").lower()
    if re.search(r"\b(?:ingen|inget|inga|utan|no|without)\s+(?:(?:any|some)\s+)?(?:sno|snow)\b", normalized):
        return False
    return bool(re.search(r"\b(?:sno|snow|blizzard)\w*\b", normalized))


def add_prompt_snow(image, prompt, seed):
    if not prompt_requests_snow(prompt):
        return image

    from PIL import Image, ImageDraw, ImageFilter

    import unicodedata

    normalized = unicodedata.normalize("NFD", prompt).encode("ascii", "ignore").decode("ascii").lower()
    if any(word in normalized for word in ("massa", "massor", "mycket", "heavy", "lots", "blizzard", "tata", "storm")):
        flake_count = 1600
    elif any(word in normalized for word in ("lite", "latt", "light", "few", "sparse")):
        flake_count = 220
    else:
        flake_count = 800

    rng = random.Random(seed)
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    scale = min(image.size) / 1024
    for _ in range(round(flake_count * image.width * image.height / (1024 * 1024))):
        x, y = rng.randrange(image.width), rng.randrange(image.height)
        size = rng.choices((1, 2, 3, 5, 8, 12), weights=(8, 15, 28, 28, 16, 5), k=1)[0] * scale
        radius = max(1, size / 2)
        opacity = rng.randint(160, 250)
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=(255, 255, 255, opacity))

    overlay = overlay.filter(ImageFilter.GaussianBlur(radius=max(0.35, scale * 0.65)))
    return Image.alpha_composite(image.convert("RGBA"), overlay).convert("RGB")


def expand_prompt(prompt, theme):
    import unicodedata

    normalized = unicodedata.normalize("NFD", prompt).encode("ascii", "ignore").decode("ascii").lower()
    additions = []
    concepts = (
        (("jul", "christmas", "xmas", "tomte"), "Christmas holiday scene"),
        (("sno", "snow", "vinter"), "falling snow and a winter atmosphere"),
        (("guld", "gold", "varma", "warm"), "warm golden lights"),
        (("nyar", "new year", "fyrverker", "firework"), "New Year's Eve celebration and fireworks"),
        (("country", "western", "cowboy", "rodeo"), "western country music aesthetic"),
        (("dansband", "danskvall", "dance band", "folkpark"), "Swedish live dance band poster"),
        (("gitarr", "guitar", "banjo"), "guitar"),
        (("hast", "horse"), "horse"),
        (("snogubbe", "snowman"), "snowman"),
        (("julklapp", "present", "gift"), "wrapped presents"),
        (("palmer", "palm", "tropisk"), "palm trees"),
        (("sommar", "summer", "strand", "beach"), "summer beach scene"),
        (("hund", "dog"), "dog"),
        (("katt", "cat"), "cat"),
        (("hav", "ocean", "water"), "ocean water"),
        (("blom", "flower", "rose"), "flowers"),
    )
    avoid_snow = bool(re.search(r"\b(?:ingen|inget|inga|utan|no|without)\s+(?:(?:any|some)\s+)?(?:sno|snow)\b", normalized))
    for words, phrase in concepts:
        if phrase == "falling snow and a winter atmosphere" and avoid_snow:
            continue
        if any(word in normalized for word in words) and phrase not in additions:
            additions.append(phrase)
    theme_phrases = {
        "christmas": "Christmas",
        "newyear": "New Year's Eve",
        "country": "country music",
        "dance": "live Swedish dance music",
        "summer": "summer",
    }
    if theme in theme_phrases and theme_phrases[theme].lower() not in normalized:
        additions.append(theme_phrases[theme])
    prompt_parts = [prompt.strip()]
    if additions:
        prompt_parts.append(", ".join(additions))
    prompt_parts.append("beautifully detailed, coherent composition, natural lighting, no text, no letters, no watermark")
    return ", ".join(part for part in prompt_parts if part)


class ImageHandler(BaseHTTPRequestHandler):
    def send_json(self, status, payload):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if urlparse(self.path).path != "/health":
            return self.send_json(404, {"error": "Not found"})
        self.send_json(200, {
            "ready": (MODEL_DIR / "model_index.json").is_file(),
            "model": "Stable Diffusion XL",
        })

    def do_POST(self):
        if urlparse(self.path).path != "/generate":
            return self.send_json(404, {"error": "Not found"})
        if not GENERATION_LOCK.acquire(blocking=False):
            return self.send_json(429, {"error": "An image is already being generated. Please wait."})
        try:
            self.generate_image()
        finally:
            GENERATION_LOCK.release()

    def generate_image(self):
        global IMAGE_PIPELINE
        try:
            content_length = int(self.headers.get("Content-Length", "0"))
            if content_length <= 0 or content_length > MAX_REQUEST_BYTES:
                return self.send_json(413, {"error": "The request is empty or too large."})
            request = json.loads(self.rfile.read(content_length))
            prompt = request.get("prompt")
            theme = request.get("theme", "auto")
            width, height = request.get("width"), request.get("height")
            image_data = request.get("image")
            if not isinstance(prompt, str) or not prompt.strip() or len(prompt) > 1600:
                return self.send_json(400, {"error": "Write a prompt up to 1600 characters."})
            if (width, height) not in ALLOWED_SIZES:
                return self.send_json(400, {"error": "Choose one of the supported image sizes."})

            import torch
            from PIL import Image, ImageOps
            from diffusers import StableDiffusionXLImg2ImgPipeline

            with PIPELINE_LOCK:
                text_pipeline = load_pipelines()
                generator = torch.Generator(device="cuda").manual_seed(secrets.randbelow(2**32 - 1))
                positive_prompt = expand_prompt(prompt, theme)
                negative_prompt = "blurry, low quality, distorted, poorly composed, text, letters, watermark"
                if image_data:
                    if not isinstance(image_data, str) or not image_data.startswith("data:image/"):
                        return self.send_json(400, {"error": "The reference image format is invalid."})
                    if IMAGE_PIPELINE is None:
                        IMAGE_PIPELINE = load_image_pipeline()
                    encoded = image_data.split(",", 1)[1]
                    source = Image.open(io.BytesIO(base64.b64decode(encoded, validate=True))).convert("RGB")
                    source = ImageOps.fit(source, (width, height), method=Image.Resampling.LANCZOS)
                    positive_prompt += (
                        ", preserve the exact identity, face, facial features, expression, age, "
                        "skin tone and appearance of every person in the reference photo; "
                        "keep the original people unchanged while applying the requested edits to the surroundings"
                    )
                    negative_prompt += (
                        ", different person, changed identity, altered face, changed facial features, "
                        "different expression, changed age, changed skin tone, extra people"
                    )
                    result = IMAGE_PIPELINE(
                        prompt=positive_prompt,
                        negative_prompt=negative_prompt,
                        image=source,
                        strength=0.58,
                        guidance_scale=6.5,
                        num_inference_steps=28,
                        generator=generator,
                    ).images[0]
                else:
                    result = text_pipeline(
                        prompt=positive_prompt,
                        negative_prompt=negative_prompt,
                        width=width,
                        height=height,
                        guidance_scale=6.5,
                        num_inference_steps=28,
                        generator=generator,
                    ).images[0]

                result = add_prompt_snow(result, prompt, generator.initial_seed())
                if image_data:
                    result = preserve_detected_faces(source, result)

            buffer = io.BytesIO()
            result.save(buffer, format="PNG", optimize=True)
            image = base64.b64encode(buffer.getvalue()).decode("ascii")
            self.send_json(200, {"image": "data:image/png;base64," + image, "seed": generator.initial_seed()})
            del result
            torch.cuda.empty_cache()
        except Exception as error:
            traceback.print_exc()
            self.send_json(500, {"error": str(error) or "The local image model failed."})

    def log_message(self, format_string, *args):
        print("local-ai:", format_string % args, flush=True)


if __name__ == "__main__":
    print("Local image AI listening at http://127.0.0.1:8188", flush=True)
    HTTPServer(("127.0.0.1", 8188), ImageHandler).serve_forever()
