$(function () {
  const $msg = $("#msg");

  function showMsg(type, text) {
    $msg.removeClass("d-none alert-success alert-danger")
        .addClass(type === "success" ? "alert-success" : "alert-danger")
        .text(text);
  }

  $("#loginForm").on("submit", async function (e) {
    e.preventDefault();

    const data = {
      username: this.username.value.trim(),
      password: this.password.value
    };

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const json = await res.json();
      if (!res.ok) return showMsg("error", json.message || "Login failed");

      localStorage.setItem("token", json.token);
      localStorage.setItem("username", json.user.username);

      showMsg("success", "Login successful! Redirecting...");
      setTimeout(() => window.location.href = "/view/rooms.html", 700);
    } catch (err) {
      showMsg("error", "Server error");
    }
  });
});
