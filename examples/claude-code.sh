#!/bin/sh
# Config manual untuk Claude Code. Biasanya tidak perlu: wizard sudah memasangnya.
# Token diambil dari ~/.agent-relay/config.json tanpa dicetak.
TOKEN=$(node -e 'console.log(require(require("os").homedir()+"/.agent-relay/config.json").token)')
claude mcp add-json agent-relay --scope user "{\"type\":\"http\",\"url\":\"https://agent-relay.alfthr378.workers.dev/mcp\",\"headers\":{\"Authorization\":\"Bearer $TOKEN\"}}"
claude mcp list
