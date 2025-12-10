#!/usr/bin/env bash
set -euo pipefail

# StarNet Local Testnet Deployment
# Starts a local P2P network for testing

echo "StarNet Testnet Deployment"
echo "=========================="

# Configuration
NUM_NODES="${NUM_NODES:-3}"
BASE_PORT="${BASE_PORT:-9000}"
DATA_DIR="${DATA_DIR:-/tmp/starnet-testnet}"

# Cleanup previous runs
rm -rf "$DATA_DIR"
mkdir -p "$DATA_DIR"

echo "Starting $NUM_NODES nodes..."

PIDS=()

for i in $(seq 1 $NUM_NODES); do
    NODE_PORT=$((BASE_PORT + i))
    NODE_DIR="${DATA_DIR}/node${i}"
    mkdir -p "$NODE_DIR"
    
    echo "Starting node $i on port $NODE_PORT..."
    
    # Start node (placeholder - replace with actual binary)
    # ./starnet-node --port $NODE_PORT --data-dir "$NODE_DIR" &
    # For now, simulate with a simple TCP listener
    nc -l -k 127.0.0.1 $NODE_PORT > "${NODE_DIR}/log.txt" 2>&1 &
    PIDS+=($!)
    
    echo "  Node $i started (PID: ${PIDS[-1]})"
done

echo ""
echo "Testnet started with $NUM_NODES nodes"
echo "Ports: $((BASE_PORT + 1)) - $((BASE_PORT + NUM_NODES))"
echo ""

# Wait for nodes to initialize
sleep 2

# Health check
echo "Running health checks..."
ALL_HEALTHY=true
for i in $(seq 1 $NUM_NODES); do
    NODE_PORT=$((BASE_PORT + i))
    if nc -z 127.0.0.1 $NODE_PORT 2>/dev/null; then
        echo "  Node $i: OK"
    else
        echo "  Node $i: FAILED"
        ALL_HEALTHY=false
    fi
done

if $ALL_HEALTHY; then
    echo ""
    echo "All nodes healthy!"
    echo ""
    echo "To stop the testnet, run:"
    echo "  kill ${PIDS[*]}"
else
    echo ""
    echo "Some nodes failed to start"
    exit 1
fi

# Keep running
wait
