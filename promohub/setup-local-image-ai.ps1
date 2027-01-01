$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$aiRoot = Join-Path $env:LOCALAPPDATA 'SDM-PromoStudio\image-ai'
$venv = Join-Path $aiRoot 'venv'
$python = Join-Path $venv 'Scripts\python.exe'
$modelDir = Join-Path $aiRoot 'models\sdxl-base-1.0'

if (-not (Get-Command py -ErrorAction SilentlyContinue)) {
    throw 'Python 3.13 is required. Install Python 3.13 and run this setup again.'
}

if (-not (Test-Path $python)) {
    py -3.13 -m venv $venv
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the local Python environment.' }
}

& $python -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw 'Could not update pip.' }
& $python -m pip install 'torch==2.11.0' --index-url https://download.pytorch.org/whl/cu128 --extra-index-url https://pypi.org/simple
if ($LASTEXITCODE -ne 0) { throw 'Could not install CUDA-enabled PyTorch.' }
& $python -m pip install 'diffusers>=0.35' 'transformers>=4.45,<6' 'accelerate>=1.0' safetensors huggingface_hub pillow 'opencv-python-headless==4.11.0.86'
if ($LASTEXITCODE -ne 0) { throw 'Could not install the local image-generation libraries.' }

$env:SDM_AI_MODEL_DIR = $modelDir
& $python (Join-Path $PSScriptRoot 'download-sdxl.py')
if ($LASTEXITCODE -ne 0) { throw 'Could not download the SDXL model.' }

Write-Host 'Local image AI is installed. Restart PromoStudio with npm start to use it.'
