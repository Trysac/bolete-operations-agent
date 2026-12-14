# Local validation only. `make help` lists the targets.
# Every `ci`/`e2e` run appends one line to devlog/ci.jsonl through scripts/run-target.mjs.
# Runs in Git Bash on Windows (GNU make) and on Linux/macOS.
.DEFAULT_GOAL := help
.PHONY: help setup ci e2e e2e-if-present lint typecheck test build gitleaks audit format

RUN_TARGET := node scripts/run-target.mjs

help: ## List targets
	@grep -E '^[a-z0-9-]+:.*## ' Makefile | sed 's/:.*## /\t/'

setup: ## Install dependencies and the pre-push hook
	npm ci
	git config --local core.hooksPath .githooks

# format-check is not part of ci: the repo does not pass prettier yet (203 files differ, mostly
# the Lovable-generated UI). Run `make format` once in its own commit, then add it to the list.
ci: ## Lint, types, tests, build, secrets, audit, e2e (skipped if `npm run e2e` is missing)
	@$(RUN_TARGET) ci lint typecheck test build gitleaks audit e2e-if-present

e2e: ## Playwright end-to-end run (needs the `e2e` npm script)
	@$(RUN_TARGET) e2e e2e-if-present

e2e-if-present:
	@node scripts/ci-run-e2e.mjs

format: ## Rewrite code with prettier
	npx prettier --write .

lint:
	npx eslint .

typecheck:
	npx tsc --noEmit -p .

test: ## Unit and eval tests (no network, no model calls)
	npx vitest run --reporter=default --reporter=json --outputFile.json=.build/vitest.json

build: ## Default (Cloudflare) build
	npm run build

gitleaks: ## Secret scan over the whole git history
	gitleaks git --redact --no-banner .

audit: ## Dependency audit (high and critical fail)
	npm audit --audit-level=high
