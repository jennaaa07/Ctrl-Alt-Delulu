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
    }
  }, [userId]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 60000); 
    window.addEventListener("focus", refresh); 
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);

  return { count, refresh };
}