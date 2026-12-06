import { useCallback, useEffect, useState } from "react";
import * as groupService from "../services/groupService";

export default function useInvitationCount(userId) {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!userId) {
      setCount(0);
      return;
    }
    try {
      setCount((await groupService.listMyInvitations()).length);
    } catch {
      /* the badge is optional, so errors are ignored here */
    }
  }, [userId]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000); // check once a minute
    window.addEventListener("focus", refresh); // and when the user comes back to the tab
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  return { count, refresh };
}