import { setupServer } from "msw/node"

import { handlers } from "@/mocks/handlers"

/** MSW server used by the test suite (same handlers as the browser mocks). */
export const server = setupServer(...handlers)
