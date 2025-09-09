import React, { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, useNavigate, useParams, Link } from "react-router-dom";
import { v4 as uuidv4 } from "uuid";
import {
  ThemeProvider,
  createTheme,
  CssBaseline,
  Container,
  Typography,
  TextField,
  Button,
  Grid,
  Paper,
  Box,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  IconButton,
  Tooltip,
  Stack,
} from "@mui/material";
import LaunchIcon from "@mui/icons-material/Launch";

/* -------- Local Storage Keys -------- */
const LINKS_KEY = "shortener_links_v1";
const LOGS_KEY = "shortener_logs_v1";

/* -------- Dark Theme -------- */
const darkTheme = createTheme({
  palette: {
    mode: "dark",
    background: {
      default: "#101010",
      paper: "#181818",
    },
    primary: {
      main: "#8f6ed5", // violet for accent on IconButton
    },
    text: {
      primary: "#fff",
      secondary: "#b0b0b0",
    },
  },
  components: {
    MuiPaper: { styleOverrides: { root: { background: "#181818", color: "#fff" } } },
    MuiCard: { styleOverrides: { root: { background: "#181818", color: "#fff" } } },
    MuiTableCell: {
      styleOverrides: {
        root: { fontSize: "1rem", color: "#fff", background: "transparent" },
        head: { color: "#fff", background: "transparent", fontWeight: 700 },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          background: "linear-gradient(90deg, #2b32b2 0%, #8f6ed5 100%)",
          color: "#fff",
          borderRadius: "12px",
          boxShadow: "0 4px 12px #8f6ed577",
          fontWeight: 600,
        },
        contained: {
          background: "linear-gradient(90deg, #2b32b2 0%, #8f6ed5 100%)",
          color: "#fff",
        },
        outlined: {
          background: "linear-gradient(90deg, #2b32b2 0%, #8f6ed5 100%)",
          color: "#fff",
          border: "none"
        },
        text: {
          background: "transparent",
          color: "#fff"
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          background: "linear-gradient(90deg, #2b32b2 0%, #8f6ed5 100%)",
          color: "#fff",
        }
      }
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          background: "#252525",
          color: "#fff"
        }
      }
    }
  },
});

/* -------- Logger -------- */
function addLog(event) {
  const record = {
    id: uuidv4(),
    timestamp: new Date().toISOString(),
    ...event,
  };
  try {
    const prevLogs = JSON.parse(localStorage.getItem(LOGS_KEY) || "[]");
    prevLogs.unshift(record);
    localStorage.setItem(LOGS_KEY, JSON.stringify(prevLogs.slice(0, 1000)));
  } catch (err) {
    console.error("Failed to log:", err);
  }
}

/* -------- Storage Helpers -------- */
function getLinks() {
  try {
    return JSON.parse(localStorage.getItem(LINKS_KEY) || "[]");
  } catch {
    return [];
  }
}
function setLinks(data) {
  localStorage.setItem(LINKS_KEY, JSON.stringify(data));
}

/* -------- Validation -------- */
function checkUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
function checkShortcode(code) {
  return /^[A-Za-z0-9_-]{4,20}$/.test(code || "");
}

/* -------- Shortcode Generator -------- */
function makeShortcode(existing) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let code = "";
  do {
    code = "";
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (existing.some((l) => l.shortcode === code));
  return code;
}

/* -------- Main App -------- */
export default function App() {
  return (
    <ThemeProvider theme={darkTheme}>
      <CssBaseline />
      <Box sx={{
        minHeight: "100vh",
        width: "100vw",
        backgroundColor: "#101010",
        boxSizing: "border-box",
      }}>
        <Router>
          <Container maxWidth="md" sx={{ py: 4 }}>
            <Typography
              variant="h4"
              align="center"
              gutterBottom
              sx={{
                fontWeight: 700,
                letterSpacing: "0.05em",
                textShadow: "0 2px 8px #8f6ed522",
                color: "#fff",
              }}
            >
              URL Shortener - Client Side
            </Typography>
            <Box sx={{ mb: 2, display: "flex", justifyContent: "center", gap: 2 }}>
              <Button component={Link} to="/" variant="contained">Shorten URLs</Button>
              <Button component={Link} to="/stats" variant="contained">Statistics</Button>
            </Box>
            <Routes>
              <Route path="/" element={<ShortenPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/:shortcode" element={<RedirectHandler />} />
            </Routes>
          </Container>
        </Router>
      </Box>
    </ThemeProvider>
  );
}

/* -------- Shorten Page -------- */
function ShortenPage() {
  const [rows, setRows] = useState([emptyRow()]);
  const [links, setAllLinks] = useState(getLinks());

  useEffect(() => {
    setLinks(links);
  }, [links]);

  const handleChange = (i, field, value) => {
    const updated = [...rows];
    updated[i] = { ...updated[i], [field]: value };
    setRows(updated);
  };

  const addRow = () => {
    if (rows.length < 5) setRows([...rows, emptyRow()]);
  };
  const removeRow = (i) => {
    if (rows.length > 1) setRows(rows.filter((_, idx) => idx !== i));
  };

  const createLinks = () => {
    const existing = getLinks();
    const batch = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];

      if (!checkUrl(r.url)) {
        addLog({ level: "error", type: "URL_ERROR", payload: { row: i + 1, url: r.url } });
        alert(`Row ${i + 1}: Invalid URL`);
        return;
      }

      let validity = parseInt(r.validity, 10);
      if (isNaN(validity) || validity <= 0) validity = 30;

      let code = r.shortcode?.trim();
      if (code) {
        if (!checkShortcode(code)) {
          addLog({ level: "error", type: "SHORTCODE_ERROR", payload: { code } });
          alert(`Row ${i + 1}: Invalid shortcode format`);
          return;
        }
        if (existing.concat(batch).some((l) => l.shortcode === code)) {
          addLog({ level: "error", type: "COLLISION", payload: { code } });
          alert(`Row ${i + 1}: Shortcode already exists`);
          return;
        }
      } else {
        code = makeShortcode(existing.concat(batch));
      }

      const created = new Date();
      const expires = new Date(created.getTime() + validity * 60000);

      const entry = {
        id: uuidv4(),
        originalUrl: r.url,
        shortcode: code,
        createdAt: created.toISOString(),
        expiryAt: expires.toISOString(),
        clicks: [],
      };

      batch.push(entry);
      addLog({ level: "info", type: "CREATE", payload: { entry } });
    }

    const updated = [...batch, ...existing];
    setAllLinks(updated);
    setLinks(updated);
    alert("Short links created successfully!");
  };

  return (
    <Box>
      <Paper sx={{ p: 2, mb: 3, borderRadius: 3, boxShadow: "0 8px 32px #222" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: "#fff" }}>
          Create Short Links (max 5)
        </Typography>
        <Grid container spacing={2} sx={{ mt: 1 }}>
          {rows.map((r, idx) => (
            <Grid item xs={12} key={idx}>
              <Card>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <TextField
                        fullWidth
                        label={`Original URL (${idx + 1})`}
                        value={r.url}
                        sx={{
                          "& .MuiOutlinedInput-root": { background: "#252525", color: "#fff" },
                          "& .MuiInputLabel-root": { color: "#8f6ed5" }
                        }}
                        onChange={(e) => handleChange(idx, "url", e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <TextField
                        fullWidth
                        label="Validity (minutes)"
                        value={r.validity}
                        sx={{
                          "& .MuiOutlinedInput-root": { background: "#252525", color: "#fff" },
                          "& .MuiInputLabel-root": { color: "#8f6ed5" }
                        }}
                        onChange={(e) => handleChange(idx, "validity", e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <TextField
                        fullWidth
                        label="Custom shortcode (optional)"
                        value={r.shortcode}
                        sx={{
                          "& .MuiOutlinedInput-root": { background: "#252525", color: "#fff" },
                          "& .MuiInputLabel-root": { color: "#8f6ed5" }
                        }}
                        onChange={(e) => handleChange(idx, "shortcode", e.target.value)}
                      />
                    </Grid>
                    <Grid item xs={12}>
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Button
                          onClick={() => removeRow(idx)}
                          variant="text"
                        >
                          Remove
                        </Button>
                        {idx === rows.length - 1 && rows.length < 5 && (
                          <Button
                            variant="contained"
                            onClick={addRow}
                          >
                            Add Row
                          </Button>
                        )}
                      </Stack>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
        <Box sx={{ mt: 2, display: "flex", justifyContent: "flex-end" }}>
          <Button
            variant="contained"
            onClick={createLinks}
          >
            Create
          </Button>
        </Box>
      </Paper>

      <Paper sx={{ p: 2, borderRadius: 3, boxShadow: "0 8px 32px #222" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: "#fff" }}>
          Recently Created
        </Typography>
        <Table sx={{ borderRadius: 2, overflow: "hidden", boxShadow: "0 4px 24px #222" }}>
          <TableHead>
            <TableRow>
              <TableCell>Short</TableCell>
              <TableCell>Original</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Expiry</TableCell>
              <TableCell>Clicks</TableCell>
              <TableCell>Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {links.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  <Link to={`/${l.shortcode}`} style={{
                    color: "#8f6ed5",
                    textDecoration: "none",
                    fontWeight: 600
                  }}>
                    {window.location.origin}/{l.shortcode}
                  </Link>
                </TableCell>
                <TableCell sx={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>
                  {l.originalUrl}
                </TableCell>
                <TableCell>{new Date(l.createdAt).toLocaleString()}</TableCell>
                <TableCell>{new Date(l.expiryAt).toLocaleString()}</TableCell>
                <TableCell>{l.clicks.length}</TableCell>
                <TableCell>
                  <Tooltip title="Open short link">
                    <IconButton component={Link} to={`/${l.shortcode}`}>
                      <LaunchIcon sx={{ color: "#fff" }} />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}

function emptyRow() {
  return { url: "", validity: "30", shortcode: "" };
}

/* -------- Redirect Handler -------- */
function RedirectHandler() {
  const { shortcode } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const links = getLinks();
      const found = links.find((l) => l.shortcode === shortcode);

      if (!found) {
        addLog({ level: "error", type: "REDIRECT", payload: { message: "Not found", shortcode } });
        alert("Short link not found");
        navigate("/");
        return;
      }

      if (new Date(found.expiryAt) < new Date()) {
        addLog({ level: "info", type: "REDIRECT", payload: { message: "Expired", shortcode } });
        alert("This link has expired");
        navigate("/");
        return;
      }

      const click = await captureClick();
      found.clicks.push(click);

      setLinks(links.map((l) => (l.shortcode === shortcode ? found : l)));
      addLog({ level: "info", type: "CLICK", payload: { shortcode, click } });

      window.location.href = found.originalUrl;
    })();
  }, [shortcode, navigate]);

  return (
    <Box sx={{ textAlign: "center", mt: 8 }}>
      <Typography
        sx={{
          color: "#fff",
          letterSpacing: ".08em",
          fontWeight: 600,
          fontSize: "1.5rem"
        }}
      >
        Redirecting...
      </Typography>
    </Box>
  );
}

async function captureClick() {
  const timestamp = new Date().toISOString();
  const referrer = document.referrer || "direct";
  const agent = navigator.userAgent || "unknown";
  let location = "unknown";

  if (navigator.geolocation) {
    try {
      const pos = await new Promise((res, rej) => {
        navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000 });
      });
      location = `${pos.coords.latitude.toFixed(2)},${pos.coords.longitude.toFixed(2)}`;
    } catch {
      location = Intl.DateTimeFormat().resolvedOptions().timeZone || "unknown";
    }
  }

  return { timestamp, referrer, userAgent: agent, location };
}

/* -------- Stats Page -------- */
function StatsPage() {
  const [links, setLinksState] = useState(getLinks());
  const [logs, setLogs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(LOGS_KEY) || "[]");
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const sync = () => {
      setLinksState(getLinks());
      try {
        setLogs(JSON.parse(localStorage.getItem(LOGS_KEY) || "[]"));
      } catch {
        setLogs([]);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const clearAll = () => {
    if (!window.confirm("Clear all data?")) return;
    localStorage.removeItem(LINKS_KEY);
    localStorage.removeItem(LOGS_KEY);
    setLinksState([]);
    setLogs([]);
    addLog({ level: "info", type: "CLEAR", payload: { message: "Data cleared" } });
  };

  return (
    <Box>
      <Paper sx={{ p: 2, mb: 2, borderRadius: 3, boxShadow: "0 8px 32px #222" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: "#fff" }}>
          All Shortened Links
        </Typography>
        <Table sx={{ borderRadius: 2, overflow: "hidden", boxShadow: "0 4px 24px #222" }}>
          <TableHead>
            <TableRow>
              <TableCell>Short</TableCell>
              <TableCell>Original</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Expiry</TableCell>
              <TableCell>Clicks</TableCell>
              <TableCell>Details</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {links.map((l) => (
              <TableRow key={l.id}>
                <TableCell style={{ color: "#8f6ed5", fontWeight: 600 }}>
                  {window.location.origin}/{l.shortcode}
                </TableCell>
                <TableCell sx={{ maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis" }}>{l.originalUrl}</TableCell>
                <TableCell>{new Date(l.createdAt).toLocaleString()}</TableCell>
                <TableCell>{new Date(l.expiryAt).toLocaleString()}</TableCell>
                <TableCell>{l.clicks.length}</TableCell>
                <TableCell>
                  <Button size="small" onClick={() => showDetails(l)}>
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <Box sx={{ display: "flex", justifyContent: "flex-end", mt: 2 }}>
          <Button color="error" onClick={clearAll}>
            Clear All
          </Button>
        </Box>
      </Paper>

      <Paper sx={{ p: 2, borderRadius: 3, boxShadow: "0 8px 32px #222" }}>
        <Typography variant="h6" sx={{ fontWeight: 600, color: "#fff" }}>
          Recent Logs
        </Typography>
        <Box sx={{ maxHeight: 300, overflow: "auto" }}>
          {logs.map((log) => (
            <Box key={log.id} sx={{ borderBottom: "1px solid #333", p: 1 }}>
              <Typography variant="body2" sx={{ color: "#fff" }}>
                [{new Date(log.timestamp).toLocaleString()}] <strong>{log.type}</strong> — {log.level}
              </Typography>
              <Typography variant="caption" sx={{ color: "#ccc" }}>{JSON.stringify(log.payload)}</Typography>
            </Box>
          ))}
        </Box>
      </Paper>
    </Box>
  );
}

function showDetails(link) {
  const win = window.open("", "_blank", "width=800,height=600");
  win.document.write("<h3 style='color:#fff;background:#181818;padding:8px;border-radius:8px;'>Click Details</h3>");
  win.document.write(`<p style='color:#8f6ed5'><b>Short:</b> ${window.location.origin}/${link.shortcode}</p>`);
  win.document.write(`<p style='color:#8f6ed5'><b>Original:</b> ${link.originalUrl}</p>`);
  win.document.write(`<p style='color:#8f6ed5'><b>Created:</b> ${new Date(link.createdAt).toLocaleString()}</p>`);
  win.document.write(`<p style='color:#8f6ed5'><b>Expiry:</b> ${new Date(link.expiryAt).toLocaleString()}</p>`);
  win.document.write("<table border='1' style='width:100%;border-collapse:collapse;background:#252525;color:#fff;border-radius:8px;'><tr><th>#</th><th>Time</th><th>Referrer</th><th>Location</th><th>User Agent</th></tr>");
  link.clicks.forEach((c, i) => {
    win.document.write(`<tr><td>${i + 1}</td><td>${new Date(c.timestamp).toLocaleString()}</td><td>${c.referrer}</td><td>${c.location}</td><td>${c.userAgent}</td></tr>`);
  });
  win.document.write("</table>");
}
