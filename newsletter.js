// RETRY FAILED RSS REQUESTS

async function fetchDispatch(attempts = 3) {
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(
        "https://buttondown.com/nice.damage/rss"
      );

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      return await response.text();

    } catch (error) {
      if (i === attempts - 1) throw error;

      await new Promise(resolve =>
        setTimeout(resolve, 1500 * (i + 1))
      );
    }
  }
}

// LOAD NEWSLETTER FEED

async function loadDispatch() {
  const container = document.getElementById("dispatch-feed");

  if (!container) return;

  try {
    const xml = await fetchDispatch();

    const feed = new DOMParser().parseFromString(
      xml,
      "text/xml"
    );

    if (feed.querySelector("parsererror")) {
      throw new Error("Invalid RSS feed");
    }

    const posts = Array.from(
      feed.querySelectorAll("item")
    );

    // Newest entries first
    posts.sort((a, b) =>
      new Date(b.querySelector("pubDate").textContent) -
      new Date(a.querySelector("pubDate").textContent)
    );

    container.replaceChildren();

    if (!posts.length) {
      container.textContent = "no dispatches yet...";
      return;
    }

    posts.forEach(post => {
      const article = document.createElement("article");
      article.className = "dispatch-entry";

      // Publication date
      const date = document.createElement("h2");
      date.className = "dispatch-date";

      date.textContent = new Date(
        post.querySelector("pubDate").textContent
      ).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "America/Vancouver"
      }).toLowerCase();

      // Publication content
      const content = document.createElement("div");
      content.className = "dispatch-body";

      content.innerHTML = DOMPurify.sanitize(
        post.querySelector("description").textContent
      );

      // Decorative divider
      const divider = document.createElement("div");
      divider.className = "dispatch-divider";
      divider.innerHTML = `
        <span class="divider-line"></span>
        <span>✯ ༺</span>
        <span> ❤︎ </span>
        <span>༻ ✯</span>
        <span class="divider-line"></span>
      `;

      article.append(date, content, divider);
      container.appendChild(article);
    });

  } catch (error) {
    container.textContent =
      "transmission interrupted... please try again later.";

    console.error("Dispatch error:", error);
  }
}

document.addEventListener("DOMContentLoaded", loadDispatch);