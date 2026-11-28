import "@testing-library/jest-dom/vitest"
import { revalidatePath } from "next/cache"
import { redirect, usePathname } from "next/navigation"
import {vi} from "vitest"

process.env.SESSION_SECRET = "mock-secret-key-32-chars-minimum-for-unit-tests!!";
process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = "SB-Mid-client-mock-key";
process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-mock-key";

vi.mock("next/navigation", () => ({
    useRouter: () => ({
        push: vi.fn(),
        replace: vi.fn(),
        refresh: vi.fn(),
        back: vi.fn(),
    }),
    usePathname: () => "/learn",
    redirect: vi.fn(),
    notFound: vi.fn(),
}));

vi.mock("next/cache", () => ({
    revalidatePath: vi.fn(),
}));

