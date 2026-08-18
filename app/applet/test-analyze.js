async function test() {
  try {
    const response = await fetch("http://localhost:3000/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        videoTopic: "تست کبد چرب",
        draftDetails: "توضیحات تست",
        tone: "آموزشی",
        keywords: "کبد",
        duration: "5 دقیقه",
      }),
    });

    console.log("Status:", response.status);
    console.log("Headers:", response.headers);
    const text = await response.text();
    console.log("Body length:", text.length);
    console.log("Body preview:", text.substring(0, 1000));
  } catch (err) {
    console.error("Fetch error:", err);
  }
}

test();
