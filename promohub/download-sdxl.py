import os
from pathlib import Path

import torch
from huggingface_hub import snapshot_download

if not torch.cuda.is_available():
    raise SystemExit("CUDA is not available. The local image model needs a supported NVIDIA GPU.")

model_dir = Path(os.environ["SDM_AI_MODEL_DIR"])
snapshot_download(
    repo_id="stabilityai/stable-diffusion-xl-base-1.0",
    local_dir=model_dir,
    allow_patterns=[
        "model_index.json",
        "scheduler/scheduler_config.json",
        "text_encoder/config.json",
        "text_encoder/model.fp16.safetensors",
        "text_encoder_2/config.json",
        "text_encoder_2/model.fp16.safetensors",
        "tokenizer/*",
        "tokenizer_2/*",
        "unet/config.json",
        "unet/diffusion_pytorch_model.fp16.safetensors",
        "vae/config.json",
        "vae/diffusion_pytorch_model.fp16.safetensors",
    ],
)

print(
    "Ready:",
    torch.cuda.get_device_name(0),
    "|",
    torch.cuda.get_device_properties(0).total_memory // 1024**3,
    "GB VRAM",
)
