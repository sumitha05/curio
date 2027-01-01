"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};
/** Days and times depend on where the reader is, so they are left to their browser. */
export const useInBrowser = () => useSyncExternalStore(never, () => true, () => false);
