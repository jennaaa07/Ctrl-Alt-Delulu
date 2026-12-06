import { useCallback, useEffect, useState } from "react";
import * as groupService from "../services/groupService";

// My workspaces and the invitations waiting for me
export default function useGroupDirectory(userId) {
  const [groups, setGroups] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    try {
      setError("");
      const [g, i] = await Promise.all([groupService.listMyGroups(), groupService.listMyInvitations()]);
      setGroups(g);
      setInvitations(i);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { groups, invitations, loading, error, reload };
}