import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Link/useRouter που προσθέτουν αυτόματα το /en όταν χρειάζεται
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
