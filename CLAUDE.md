# POS HoloAI — ghi chú cho AI/agent

- Monorepo pnpm: `apps/server` (Fastify + node:sqlite), `apps/web` (React/Vite/Tailwind 4), `packages/shared`, `launcher` (C# 5, .NET 4.8, build bằng `launcher/build.ps1`), `installer` (NSIS).
- Node portable ở `.tools/node` (gitignore): trong bash `export PATH="$PWD/.tools/node:$PATH"`.
- Lệnh: `pnpm test` (vitest, gồm nghiệm thu T01–T24 trong `tests/`), `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm package`.
- Bất biến: tiền = số nguyên đồng; số lượng = milli; tồn chỉ đổi qua `postMovement`; ghi trong `tx()` + audit; migration chỉ thêm mới; API lỗi dạng `{code,message,details}`; 428 APPROVAL_REQUIRED ⇒ client hỏi PIN rồi gửi lại với `X-Approval-Token`.
- Yêu cầu gốc: `docs/requirements/` (SRS v1.2). Quyết định kiến trúc: `docs/adr/`.
- Không đưa dữ liệu khách/thật vào test; dữ liệu thử ở `.devdata/` (gitignore).
