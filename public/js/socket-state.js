(function initPublicStore() {
  const subscribers = new Set();
  let current = null;
  const socket = io();

  function notify() {
    for (const fn of subscribers) {
      fn(current);
    }
  }

  function setState(next) {
    current = next;
    notify();
  }

  // Fix (was pages relied only on public:state, now both public:state and state_update are supported)
  socket.on("public:state", setState);
  socket.on("state_update", setState);
  socket.on("disconnect", () => document.body.classList.add("offline"));
  socket.on("connect", () => document.body.classList.remove("offline"));
  socket.on("connect_error", () => document.body.classList.add("offline"));

  window.publicDisplayStore = {
    getState() {
      return current;
    },
    subscribe(fn) {
      subscribers.add(fn);
      if (current) {
        fn(current);
      }
      return () => subscribers.delete(fn);
    }
  };
})();
