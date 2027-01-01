#!/usr/bin/env bash
set -euo pipefail
store="${RUNNER_TEMP:?}/notes-inference"
mkdir -p "$store"
cd "$store"
curl -fLsS --retry 3 --max-time 300 https://github.com/ggml-org/llama.cpp/releases/download/b13880/llama-b13880-bin-ubuntu-x64.tar.gz -o llama.tar.gz
echo '968a0f3ce8e134d4495c13cbe3eedbbbd3f41e5955024181b2bdbf8d9d5cb2f6  llama.tar.gz' | sha256sum -c
tar -xzf llama.tar.gz
curl -fLsS --retry 2 --max-time 420 https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/a06e946bb6b655725eafa393f4a9745d460374c9/Qwen3-4B-Instruct-2507-Q4_K_M.gguf -o model.gguf
echo '3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597  model.gguf' | sha256sum -c
bin=$(find . -name llama-server -type f -print -quit)
export LD_LIBRARY_PATH="$(dirname "$bin"):${LD_LIBRARY_PATH:-}"
"$bin" -m model.gguf -c 8192 -np 1 --host 127.0.0.1 --port 8092 -t 4 > model.log 2>&1 &
echo $! > server.pid
for i in {1..90}; do
  if curl -fs http://127.0.0.1:8092/health >/dev/null; then exit 0; fi
  sleep 1
done
tail -30 model.log
exit 1
