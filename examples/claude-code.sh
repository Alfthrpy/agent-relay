#!/bin/sh
# Daftarkan agent-relay ke Claude Code (scope user, berlaku di semua project).
# Simpan token di environment, jangan di file yang ikut ke git:
#   export AGENT_RELAY_TOKEN=relay_...
claude mcp add-json agent-relay --scope user '{
  "type": "http",
  "url": "https://agent-relay.alfthr378.workers.dev/mcp",
  "headers": { "Authorization": "Bearer ${AGENT_RELAY_TOKEN}" }
}'
claude mcp list
