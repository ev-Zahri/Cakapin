import "@testing-libary/jest-dom/vitest"
import { revalidatePath } from "next/cache"
import { redirect, usePathname } from "next/navigation"
import {vi} from "vitest"

process.env.SESSION_SECRET = "696a042cf39b6d1d1eceb5c1e487836130a2a22025559ac221d70e768bdc534h"
process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY = "SB-Mid-client-gGVXEbiTN7awWRDC"
process.env.MIDTRANS_SERVER_KEY = "SB-Mid-server-Dn6fE9YTpqXSQ40DR4PAz-DM"

vi.mock("next/navigation", () => ({
    userRouter: () => ({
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

