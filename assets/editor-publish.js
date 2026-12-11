"use strict";

const connectionFields = document.getElementById("connection-fields");
const repositoryField = document.getElementById("github-repository");
const branchField = document.getElementById("github-branch");
const tokenField = document.getElementById("github-token");
const connectButton = document.getElementById("github-connect");
const disconnectButton = document.getElementById("github-disconnect");
const updateButton = document.getElementById("github-update");
const publishStatus = document.getElementById("publish-status");
let githubConnection = null;
let savedDraft = JSON.stringify(data);

function publishingControls(busy = false) {
  connectionFields.hidden = connectButton.hidden = Boolean(githubConnection);
  disconnectButton.hidden = !githubConnection;
  updateButton.disabled = busy || !githubConnection;
  connectButton.disabled = disconnectButton.disabled = busy;
  connectionFields.inert = contentForm.inert = busy;
}

async function githubRequest(connection, path, body) {
  const response = await fetch(connection.api + path, {
    method: body ? "PUT" : "GET",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: "Bearer " + connection.token,
      "X-GitHub-Api-Version": "2026-03-10",
      ...(body && { "Content-Type": "application/json" })
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(20000),
    body: body ? JSON.stringify(body) : undefined
  });
  if (!response.ok) {
    const error = new Error("GitHub request failed");
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function githubHelp(error) {
  switch (error.status) {
    case 401: return "GitHub did not accept the token. Check that it is valid and has not expired.";
    case 403: return "GitHub denied access. Check the token’s repository access, Contents permissions, and branch rules.";
    case 404: return "GitHub could not find assets/content.js. Check the repository, branch, and token access.";
    case 422: return "GitHub could not save the update. Check the branch rules and try again.";
    default: return "";
  }
}

connectButton.addEventListener("click", async () => {
  if (pendingPhotos || importingContent) {
    publishStatus.textContent = "Wait for the file to finish loading before connecting.";
    return;
  }
  const repository = repositoryField.value.trim();
  const branch = branchField.value.trim();
  const token = tokenField.value.trim();
  if (!/^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i.test(repository) || repository.endsWith("/.") || repository.endsWith("/..") || !branch || !/^github_pat_[a-z0-9_]+$/i.test(token)) {
    publishStatus.textContent = "Enter owner/repository, the publishing branch, and a fine-grained GitHub token.";
    return;
  }
  publishingControls(true);
  publishStatus.textContent = "Loading the current content from GitHub…";
  tokenField.value = "";
  const connection = { repository, branch, token, api: "https://api.github.com/repos/" + repository };
  try {
    const file = await githubRequest(connection, "/contents/assets/content.js?ref=" + encodeURIComponent(branch));
    if (file.type !== "file" || !/^[a-f0-9]{40}$/.test(file.sha)) throw new Error("Missing file version");
    const blob = file.encoding === "base64" ? file : await githubRequest(connection, "/git/blobs/" + file.sha);
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(blob.content), (character) => character.charCodeAt(0)));
    const remoteContent = parseEditorContent(decoded);
    const hasDraft = JSON.stringify(data) !== savedDraft;
    if (hasDraft && JSON.stringify(remoteContent) !== JSON.stringify(parseEditorContent(savedDraft))) {
      publishStatus.textContent = "GitHub has newer content. Download your draft, open a fresh editor tab, and connect there. Reapply your edits to the latest content before publishing.";
      return;
    }
    if (!hasDraft) {
      Object.assign(data, remoteContent);
      render();
      savedDraft = JSON.stringify(data);
    }
    githubConnection = { ...connection, sha: file.sha };
    publishStatus.textContent = hasDraft
      ? "Connected to " + repository + " (" + branch + "). Your draft is ready to publish. Select Update website."
      : "Connected to " + repository + " (" + branch + "). Edit your content, then select Update website.";
  } catch (error) {
    publishStatus.textContent = githubHelp(error) || "Could not load lab content. Check your connection and make sure assets/content.js contains valid lab content.";
  } finally {
    publishingControls();
  }
});

disconnectButton.addEventListener("click", () => {
  githubConnection = null;
  publishingControls();
  publishStatus.textContent = "Disconnected. Any draft in this tab is still available to download.";
});

updateButton.addEventListener("click", async () => {
  if (!githubConnection) return;
  const source = serializeEditorContent();
  if (!source) {
    publishStatus.textContent = status.textContent;
    return;
  }
  if (JSON.stringify(data) === savedDraft) {
    publishStatus.textContent = "There are no changes to publish.";
    return;
  }
  publishingControls(true);
  publishStatus.textContent = "Saving changes to GitHub…";
  try {
    // Convert UTF-8 in chunks so large photo collections fit within the call stack.
    const bytes = new TextEncoder().encode(source);
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 8192) {
      binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192));
    }
    const result = await githubRequest(githubConnection, "/contents/assets/content.js", {
      message: "Update Digital Twin Lab content",
      content: btoa(binary),
      branch: githubConnection.branch,
      sha: githubConnection.sha
    });
    githubConnection.sha = result.content.sha;
    savedDraft = JSON.stringify(data);
    publishStatus.textContent = "Saved to GitHub. GitHub Pages will publish the new content automatically, which can take a few minutes.";
  } catch (error) {
    if (error.status === 409) {
      githubConnection = null;
      publishStatus.textContent = "The file changed on GitHub. Download your draft, reopen the editor, and reconnect before reapplying your changes.";
    } else {
      publishStatus.textContent = githubHelp(error) || "Could not confirm the update. Check the repository before retrying. Your draft is still in this tab.";
    }
  } finally {
    publishingControls();
  }
});
