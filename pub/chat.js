const socket = window.io();

const username = prompt("Your username:");
const recipient = prompt("Who do you want to chat with?");

const room = [ username, recipient ]
  .sort()
  .join("-");

const form = document.getElementById("chat-form");
const input = document.getElementById("message-input");
const messages = document.getElementById("messages");
const reciever = document.getElementById("reciever");
const recieve = document.getElementById("recieve");
const sent = document.getElementById("sent");

reciever.innerHTML = recipient;
recieve.innerHTML = recipient;

function displayMessage(data) {
  const box = document.createElement("div");
  const isMe = data.sender === username;

  box.className = isMe
    ? "rounded-full py-2 mx-6 px-4 self-end bg-green-800 w-64"
    : "rounded-full py-2 mx-6 px-4 self-start bg-black w-64";

  box.textContent = data.message;

  messages.appendChild(box);

  messages.scrollTop = messages.scrollHeight;
}

socket.on("connect", () => {
  socket.emit("join-chat", { room });
});

socket.on("chat-history", (history) => {
  messages.innerHTML = "";
  history.forEach(displayMessage);
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const message = input.value.trim();

  if (!message) return;

  socket.emit("send-message", {
    room,
    sender: username,
    message
  });

  input.value = "";

});

socket.on("receive-message", (data) => {
  displayMessage(data);
});
