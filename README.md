# cloud-pc

## MiniCPM phone chat

The MiniCPM5 chat page is a small installable web app in `mobile-chat/`. Start
`llama-server` with that directory as its static-file root:

```sh
llama-server \
  --model /path/to/MiniCPM5-1B-Q4_K_M.gguf \
  --path mobile-chat \
  --host 0.0.0.0 \
  --port 8080 \
  --threads 1 \
  --ctx-size 1024 \
  --parallel 1
```

Forward port 8080 and open its HTTPS URL on your phone. In Chrome, use **Add to
Home** in the chat header; on iPhone, open the URL in Safari, tap **Share**, then
**Add to Home Screen**. The shortcut opens directly to the chat. The app shell
can be cached for launch, but sending messages still requires the PC and model
server to be running.