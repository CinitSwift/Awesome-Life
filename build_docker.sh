#!/bin/bash
NAMESPACE="${1:-codebase_b502_app}"
docker build -t "$NAMESPACE" .