"use client";
import { useCallback, useReducer } from "react";
import type { Artwork } from "@/lib/workspace";
import type { Dispatch, SetStateAction } from "react";
type History = { past: Artwork[]; present: Artwork; future: Artwork[] };
type Action =
  | { type: "edit"; value: SetStateAction<Artwork> }
  | { type: "reset"; value: Artwork }
  | { type: "commit"; value: Artwork }
  | { type: "undo" }
  | { type: "redo" };
function reducer(state: History, action: Action): History {
  if (action.type === "commit") {
    const metadata = {
      id: action.value.id,
      ownerId: action.value.ownerId,
      updatedAt: action.value.updatedAt,
    };
    return {
      present: action.value,
      past: state.past.map((item) => ({ ...item, ...metadata })),
      future: state.future.map((item) => ({ ...item, ...metadata })),
    };
  }
  if (action.type === "reset")
    return { past: [], present: action.value, future: [] };
  if (action.type === "undo") {
    if (!state.past.length) return state;
    return {
      past: state.past.slice(0, -1),
      present: state.past[state.past.length - 1],
      future: [state.present, ...state.future],
    };
  }
  if (action.type === "redo") {
    if (!state.future.length) return state;
    return {
      past: [...state.past, state.present],
      present: state.future[0],
      future: state.future.slice(1),
    };
  }
  const next =
    typeof action.value === "function"
      ? action.value(state.present)
      : action.value;
  if (JSON.stringify(next) === JSON.stringify(state.present)) return state;
  return {
    past: [...state.past.slice(-79), state.present],
    present: next,
    future: [],
  };
}
export function useArtworkHistory(initial: Artwork) {
  const [state, dispatch] = useReducer(reducer, {
    past: [],
    present: initial,
    future: [],
  });
  const edit: Dispatch<SetStateAction<Artwork>> = useCallback(
    (value) => dispatch({ type: "edit", value }),
    [],
  );
  const reset = useCallback(
    (value: Artwork) => dispatch({ type: "reset", value }),
    [],
  );
  const commit = useCallback(
    (value: Artwork) => dispatch({ type: "commit", value }),
    [],
  );
  return {
    commit,
    artwork: state.present,
    edit,
    reset,
    undo: () => dispatch({ type: "undo" }),
    redo: () => dispatch({ type: "redo" }),
    canUndo: !!state.past.length,
    canRedo: !!state.future.length,
  };
}
