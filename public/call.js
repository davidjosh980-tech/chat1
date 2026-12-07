
const socket = io();

const username = prompt("Your username:");

const callButton = document.getElementById("call");
const endButton = document.getElementById("end");
const receiverInput = document.getElementById("receiver");
const status = document.getElementById("status");
const remoteAudio = document.getElementById("remoteAudio");

let peer;
let stream;
let otherUser;

// Wait until WebRTC has gathered connection information
function waitForICE() {
  return new Promise(resolve => {
    if (peer.iceGatheringState === "complete") {
      resolve();
    } else {
      peer.addEventListener("icegatheringstatechange", () => {
        if (peer.iceGatheringState === "complete") {
          resolve();
        }
      });
    }
  });
}

// Create WebRTC connection
function createPeer() {
  peer = new RTCPeerConnection({
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" }
    ]
  });

  peer.ontrack = (event) => {
    remoteAudio.srcObject = event.streams[ 0 ];
    remoteAudio.play().catch(() => { });
  };

  return peer;
}

// Get microphone
async function getMicrophone() {
  stream = await navigator.mediaDevices.getUserMedia({
    audio: true,
    video: false
  });

  return stream;
}

// Register user
socket.on("connect", () => {
  socket.emit("register", username);
  status.textContent = "Connected as " + username;
});

// Call someone
callButton.onclick = async () => {
  try {
    otherUser = receiverInput.value.trim();

    if (!otherUser) return alert("Enter a username");

    await getMicrophone();
    createPeer();

    stream.getTracks().forEach(track => {
      peer.addTrack(track, stream);
    });

    const offer = await peer.createOffer();

    await peer.setLocalDescription(offer);
    await waitForICE();

    socket.emit("call-user", {
      to: otherUser,
      offer: peer.localDescription
    });

    status.textContent = "Calling " + otherUser + "...";

  } catch (error) {
    status.textContent = error.message;
  }
};

// Receive incoming call
socket.on("incoming-call", async (data) => {

  const accepted = confirm("Incoming call. Accept?");

  if (!accepted) {
    socket.emit("reject-call", { to: data.from });
    return;
  }

  try {
    otherUser = data.from;

    await getMicrophone();
    createPeer();

    await peer.setRemoteDescription(data.offer);

    stream.getTracks().forEach(track => {
      peer.addTrack(track, stream);
    });

    const answer = await peer.createAnswer();

    await peer.setLocalDescription(answer);
    await waitForICE();

    socket.emit("accept-call", {
      to: data.from,
      answer: peer.localDescription
    });

    status.textContent = "In call";

  } catch (error) {
    status.textContent = error.message;
  }

});

// Caller receives acceptance
socket.on("call-accepted", async (data) => {
  otherUser = data.from;
  await peer.setRemoteDescription(data.answer);

  status.textContent = "In call";

});

// Call rejected
socket.on("call-rejected", () => {
  status.textContent = "Call rejected";
  closeCall();
});

// End call
endButton.onclick = () => {

  if (otherUser) {
    socket.emit("end-call", {
      to: otherUser
    });
  }

  closeCall();
};

// Other person ends call
socket.on("call-ended", () => {
  closeCall();
  status.textContent = "Call ended";
});

// Close connection
function closeCall() {

  if (peer) {
    peer.close();
    peer = null;
  }

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  remoteAudio.srcObject = null;
  otherUser = null;
}
