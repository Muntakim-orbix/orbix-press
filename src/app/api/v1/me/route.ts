import { isStaff } from "@/server/auth/permissions";
import { route } from "@/server/http/handler";

/** The signed-in user as the UI needs it. Roles come from the server, never the browser. */
export const GET = route({
  auth: "optional",
  handler: ({ actor }) =>
    Promise.resolve({
      user: actor && {
        id: actor.userId,
        name: actor.name,
        email: actor.email,
        emailVerified: actor.emailVerified,
        roles: [...actor.roles].sort(),
        isStaff: isStaff(actor),
      },
    }),
});
