#!/usr/bin/env bash
# Terraform por ambiente (mismo envoltorio que agentWallet-infra): el ambiente fija a la vez el bucket de estado,
# el prefijo y el var-file, para que nunca se haga un plan de staging contra el estado de producción.
#   ./infra/scripts/tf.sh staging plan
#   ./infra/scripts/tf.sh staging apply -var="image_tag=<sha>"
set -euo pipefail
AMBIENTE="${1:-}"; COMANDO="${2:-}"; shift 2 2>/dev/null || true
case "$AMBIENTE" in
  staging)    BUCKET="startiot-tfstate-staging" ;;
  production) BUCKET="startiot-tfstate-prod" ;;
  *) echo "Uso: $0 <staging|production> <init|plan|apply|output|...> [args]" >&2; exit 1 ;;
esac
cd "$(dirname "${BASH_SOURCE[0]}")/../terraform"
terraform init -reconfigure -input=false -backend-config="bucket=${BUCKET}" -backend-config="prefix=env/${AMBIENTE}"
case "$COMANDO" in
  init) ;;
  plan|apply|destroy|import)
    if [[ "$COMANDO" == "destroy" && "$AMBIENTE" == "production" ]]; then
      read -r -p "Escribe 'destruir produccion' para continuar: " C; [[ "$C" == "destruir produccion" ]] || exit 1
    fi
    terraform "$COMANDO" -var-file="environments/${AMBIENTE}.tfvars" -input=false "$@" ;;
  *) terraform "$COMANDO" "$@" ;;
esac
