$(function () {
  const $msg = $("#msg");

  function showMsg(type, text) {
    $msg.removeClass("d-none alert-success alert-danger")
        .addClass(type === "success" ? "alert-success" : "alert-danger")
        .text(text);
  }

  $("#signupForm").on("submit", async function (e) {
    e.preventDefault();

    const data = {
      username: this.username.value.trim(),
      firstname: this.firstname.value.trim(),
      lastname: this.lastname.value.trim(),
      password: this.password.value
    };

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data)
      });

      const json = await res.json();
      if (!res.ok) return showMsg("error", json.message || "Signup failed");

      showMsg("success", "Signup successful! Redirecting to login...");
      setTimeout(() => window.location.href = "/view/login.html", 800);
    } catch (err) {
      showMsg("error", "Server error");
    }
  });
});
