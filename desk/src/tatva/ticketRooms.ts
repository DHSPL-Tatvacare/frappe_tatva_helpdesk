// An open ticket's details stay live after a reconnect: the new socket is in no room, so it re-joins the ticket's and re-reads it. Frappe's ActivityTimeline does this for the conversation itself.
const UPDATE = "helpdesk:ticket-update";

// The CRM's own cap (its tatva/docRooms.js): retry for ever, but never knock more often than this.
const RETRY_DELAY_MAX_MS = 30000;

// What the server has us in: view_ticket joins and stop_view_ticket leaves, each a plain join or leave with no count.
const viewing = new Set<string>();

export const holdTicketRoom = (ticketId: string) => viewing.add(ticketId);
export const releaseTicketRoom = (ticketId: string) => viewing.delete(ticketId);

export function startTicketRooms(socket: any) {
  if (!socket) return;
  socket.io?.reconnectionAttempts?.(Infinity);
  socket.io?.reconnectionDelayMax?.(RETRY_DELAY_MAX_MS);

  // `connect` fires on the first connect too, when nothing was missed.
  let dropped = false;
  socket.on("disconnect", () => (dropped = true));
  socket.on("connect", () => {
    if (!dropped) return;
    dropped = false;
    viewing.forEach((ticket_id) => {
      socket.emit("view_ticket", ticket_id);
      // The open page's own handler re-reads the ticket, as it does for a live update.
      socket
        .listeners(UPDATE)
        .forEach((refresh: any) => refresh({ ticket_id }));
    });
  });
}
