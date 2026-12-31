(() => {
  const avatarSVG = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#64d8cb"/>
          <stop offset="100%" stop-color="#286d91"/>
        </linearGradient>
      </defs>

      <circle cx="200" cy="200" r="200" fill="url(#bg)"/>

      <path d="M65 400 Q70 285 200 275 Q330 285 335 400"
            fill="#183b58"/>

      <path d="M112 166 Q105 53 202 55
               Q302 58 290 178
               L275 226 L120 220 Z"
            fill="#252b38"/>

      <ellipse cx="200" cy="177" rx="76" ry="94"
               fill="#e8b996"/>

      <path d="M124 145 Q130 65 205 69
               Q275 67 282 145
               Q245 111 206 115
               Q160 119 124 145"
            fill="#252b38"/>

      <ellipse cx="171" cy="176" rx="7" ry="9"
               fill="#263548"/>
      <ellipse cx="229" cy="176" rx="7" ry="9"
               fill="#263548"/>

      <path d="M179 218 Q200 234 221 218"
            fill="none" stroke="#a65e58"
            stroke-width="6" stroke-linecap="round"/>

      <path d="M155 285 L200 330 L245 285"
            fill="#ffffff"/>
      <path d="M155 285 L200 330 L180 400 L100 400 Z"
            fill="#e8edf2"/>
      <path d="M245 285 L200 330 L220 400 L300 400 Z"
            fill="#d4e0e8"/>
    </svg>
  `;

  const avatarSrc =
    "data:image/svg+xml;charset=UTF-8," +
    encodeURIComponent(avatarSVG);

  function setAvatar() {
    document
      .querySelectorAll(".avatar-image, .mini-avatar-image")
      .forEach((img) => {
        img.src = avatarSrc;
        img.alt = "Avatar";
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setAvatar);
  } else {
    setAvatar();
  }
})();
