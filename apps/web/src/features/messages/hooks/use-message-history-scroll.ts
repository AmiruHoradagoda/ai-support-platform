"use client";

import { useLayoutEffect, useRef } from "react";

const NEAR_BOTTOM_THRESHOLD = 80;

type ScrollSnapshot = {
  oldestId: string | null;
  latestId: string | null;
  anchor: HTMLElement | null;
  anchorTop: number;
};

type Options = {
  enabled: boolean;
  ready: boolean;
  oldestId: string | null;
  latestId: string | null;
};

function getContentTop(viewport: HTMLElement, element: HTMLElement) {
  return (
    element.getBoundingClientRect().top -
    viewport.getBoundingClientRect().top +
    viewport.scrollTop
  );
}

function isNearBottom(viewport: HTMLElement) {
  const distance =
    viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight;

  return distance <= NEAR_BOTTOM_THRESHOLD;
}

export function useMessageHistoryScroll({
  enabled,
  ready,
  oldestId,
  latestId,
}: Options) {
  const historyRef = useRef<HTMLDivElement>(null);

  const snapshotRef = useRef<ScrollSnapshot | null>(null);

  const nearBottomRef = useRef(true);

  function handleScroll() {
    const viewport = historyRef.current;

    if (!viewport) return;

    nearBottomRef.current = isNearBottom(viewport);
  }

  function scrollToLatest() {
    const viewport = historyRef.current;

    if (!viewport) return;

    viewport.scrollTop = viewport.scrollHeight;

    nearBottomRef.current = true;
  }

  useLayoutEffect(() => {
    const viewport = historyRef.current;

    if (!enabled || !ready || !viewport) {
      snapshotRef.current = null;
      nearBottomRef.current = true;

      return;
    }

    const previous = snapshotRef.current;

    const firstMessage =
      viewport.querySelector<HTMLElement>("[data-message-id]");

    const didPrepend =
      previous !== null &&
      previous.oldestId !== oldestId &&
      previous.anchor !== null &&
      viewport.contains(previous.anchor);

    const newestChanged = previous?.latestId !== latestId;

    if (!previous || (!didPrepend && newestChanged && nearBottomRef.current)) {
      // Initial load or new message near bottom
      viewport.scrollTop = viewport.scrollHeight;
    } else if (previous.anchor && viewport.contains(previous.anchor)) {
      // Preserve position when older messages are added
      const nextTop = getContentTop(viewport, previous.anchor);

      viewport.scrollTop += nextTop - previous.anchorTop;
    }

    snapshotRef.current = {
      oldestId,
      latestId,
      anchor: firstMessage,
      anchorTop: firstMessage ? getContentTop(viewport, firstMessage) : 0,
    };

    nearBottomRef.current = isNearBottom(viewport);
  });

  return {
    historyRef,
    handleScroll,
    scrollToLatest,
  };
}
