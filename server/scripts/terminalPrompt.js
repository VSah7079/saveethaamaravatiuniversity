export function promptText(readline, question) {
  return new Promise((resolve) => readline.question(question, resolve));
}

export function promptSecret(question) {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error("Run this provisioning command in an interactive terminal.");
  }

  return new Promise((resolve, reject) => {
    let value = "";
    process.stdout.write(question);
    input.setRawMode(true);
    input.resume();

    function finish(error) {
      input.removeListener("data", onData);
      input.setRawMode(false);
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(value);
    }

    function onData(buffer) {
      const character = buffer.toString("utf8");
      if (character === "\u0003") {
        finish(new Error("Provisioning cancelled."));
      } else if (character === "\r" || character === "\n") {
        finish();
      } else if (character === "\u007f" || character === "\b") {
        value = value.slice(0, -1);
      } else if (character >= " ") {
        value += character;
      }
    }

    input.on("data", onData);
  });
}
