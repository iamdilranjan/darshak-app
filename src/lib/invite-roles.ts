// How an invite's role reads to the person being invited.
export const roleLabel = (role: string) => (role === "admin" ? "an admin" : role === "viewer" ? "a viewer" : "a member");

export const roleText = (role: string) =>
  role === "viewer"
    ? "You'll be able to see the workspace's reports and ask the AI about them."
    : role === "admin"
      ? "You'll be able to add data, build reports and manage the team."
      : "You'll be able to add data, build reports and ask the AI about them.";

// What each role can do, for the Team page. Lives here (not in a client component)
// so server pages can read it.
export const ROLE_TEXT = {
  owner: "Owner — everything, including billing",
  admin: "Admin — invite people, settings, AI key",
  member: "Member — add data, edit reports, share, AI",
  viewer: "Viewer — only views reports and asks the AI",
} as const;
