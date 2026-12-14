import { terminalEnvironment, terminalHttp } from '../_shared/terminal-live-http.mjs';

Deno.serve(terminalHttp(terminalEnvironment(Deno.env), { webhook: true }));
