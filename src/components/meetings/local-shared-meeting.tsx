"use client";

import { useSyncExternalStore } from "react";
import { parseSharedMeetingRecord, sharedMeetingKeyPrefix } from "@/lib/shared-meeting";
import { SharedMeetingLayout } from "./shared-meeting-layout";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener("hashchange", listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener("hashchange", listener);
  };
}

function getStoredShare() {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const meeting = fragment.get("meeting");
  const token = fragment.get("token");
  if (!meeting || !token) return null;
  try {
    const raw = localStorage.getItem(sharedMeetingKeyPrefix + meeting);
    return parseSharedMeetingRecord(raw)?.token === token ? raw : null;
  } catch {
    return null;
  }
}

const getServerShare = () => null;

export function LocalSharedMeeting() {
  const raw = useSyncExternalStore(subscribe, getStoredShare, getServerShare);
  return <SharedMeetingLayout meeting={parseSharedMeetingRecord(raw)?.snapshot ?? null} />;
}
