.PHONY: dev web-dev api-dev web-check api-check check

dev:
	@printf 'Run these in separate terminals:\n  make web-dev\n  make api-dev\n'

web-dev:
	cd apps/web && npm run dev

api-dev:
	cd services/api && go run ./cmd/server

web-check:
	cd apps/web && npm run lint && npm run test && npm run build

api-check:
	cd services/api && gofmt -w $$(find . -name '*.go' -type f) && go vet ./... && go test ./...

check: api-check web-check
