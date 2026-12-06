import * as mockJwks from "mock-jwks";
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from "../../src/constants/index.js";

/**
 * mock-jwks ships CJS (`dist/main.js`). Under Jest + native ESM, `import` can
 * expose `default`/`createJWKSMock` inconsistently — normalize to the factory.
 */
export function getCreateJWKSMock(): typeof import("mock-jwks").createJWKSMock {
    let factory: typeof import("mock-jwks").createJWKSMock | undefined;
    if (typeof mockJwks.createJWKSMock === "function") {
        factory = mockJwks.createJWKSMock;
    } else {
        const d = mockJwks.default;
        if (typeof d === "function") {
            factory = d as typeof import("mock-jwks").createJWKSMock;
        } else if (d && typeof d === "object" && "createJWKSMock" in d) {
            const inner = (d as { createJWKSMock: unknown }).createJWKSMock;
            if (typeof inner === "function") {
                factory = inner as typeof import("mock-jwks").createJWKSMock;
            }
        }
    }
    if (!factory) {
        throw new Error(
            "mock-jwks: could not resolve createJWKSMock — check Jest ESM/CJS interop",
        );
    }

    // The service verifies issuer/audience on access tokens. Keep test fixtures
    // realistic by adding the production claim defaults unless a test overrides
    // them explicitly.
    return ((baseUrl: string, jwksPath?: string) => {
        const mock = factory!(baseUrl, jwksPath);
        const originalToken = mock.token;
        mock.token = ((payload: Record<string, unknown> = {}) =>
            originalToken({
                iss: TOKEN_ISSUER,
                aud: TOKEN_AUDIENCE,
                ...payload,
            })) as typeof mock.token;
        return mock;
    }) as typeof import("mock-jwks").createJWKSMock;
}
