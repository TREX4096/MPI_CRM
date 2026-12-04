import { useState } from "react";

/**
 * Closes a dialog exactly once when an action-state transitions to
 * "success". This is React's documented "adjust state while rendering"
 * pattern (calling a state setter conditionally during render, not inside
 * an effect and not via a ref) -- both setState-in-effect and ref access
 * during render are disallowed by this project's lint rules.
 * https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes
 */
export function useCloseDialogOnSuccess(status: string, setOpen: (open: boolean) => void) {
  const [prevStatus, setPrevStatus] = useState(status);

  if (status !== prevStatus) {
    setPrevStatus(status);
    if (status === "success") {
      setOpen(false);
    }
  }
}
