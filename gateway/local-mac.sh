#!/bin/bash
set -eu
cd "$(dirname "$0")"
LOCAL="${SKY_RUNTIME_DIR:-../../../work}"
if [[ -f "$LOCAL/vosk/libvosk.dyld" && -d "$LOCAL/vosk-model-small-cn-0.22" ]]; then
 export SKY_VOSK_LIB="$(cd "$LOCAL" && pwd)/vosk/libvosk.dyld"
 export SKY_VOSK_MODEL="$(cd "$LOCAL" && pwd)/vosk-model-small-cn-0.22"
 echo 'Mac 离线中文听写已配置'
fi
exec node server.mjs
