"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"

export default function LoginPage() {
  const router = useRouter()
  const [mode, setMode] = useState<"login" | "signup">("login")
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)

    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
        },
      })

      if (error) {
        setMessage(error.message)
      } else if (data.user && !data.session) {
        setMessage("Account created! Check your email to confirm, then sign in.")
        setMode("login")
      } else {
        router.push("/")
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMessage(error.message)
      else router.push("/")
    }

    setBusy(false)
  }

  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      placeItems: "center",
      background: "#102d4d",
      padding: 20,
    }}>
      <div style={{
        width: "100%",
        maxWidth: 420,
        background: "#fff",
        borderRadius: 16,
        padding: 34,
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: "#f97316", color: "#fff",
            display: "grid", placeItems: "center",
            fontWeight: 800, fontSize: 16,
          }}>M</div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#102d4d" }}>moneymate</div>
            <div style={{ fontSize: 10, color: "#64748b", letterSpacing: 1.2, fontWeight: 700 }}>BUSINESS FINANCE</div>
          </div>
        </div>

        <h1 style={{ margin: 0, fontSize: 22, color: "#0f172a" }}>
          {mode === "login" ? "Sign in" : "Create account"}
        </h1>
        <p style={{ marginTop: 6, color: "#64748b", fontSize: 14 }}>
          {mode === "login"
            ? "Welcome back. Enter your details to access your business."
            : "Create your account to start tracking business finances."}
        </p>

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14, marginTop: 24 }}>
          {mode === "signup" && (
            <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#334155", fontWeight: 600 }}>
              Full name
              <input
                required
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="e.g. Cindy"
                style={inputStyle}
              />
            </label>
          )}

          <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#334155", fontWeight: 600 }}>
            Email
            <input
              required
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              style={inputStyle}
            />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 13, color: "#334155", fontWeight: 600 }}>
            Password
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              style={inputStyle}
            />
          </label>

          <button
            type="submit"
            disabled={busy}
            style={{
              height: 44, border: 0, borderRadius: 8,
              background: "#f97316", color: "#fff",
              fontSize: 15, fontWeight: 700, cursor: "pointer",
              opacity: busy ? 0.6 : 1,
            }}
          >
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        {message && (
          <div style={{
            marginTop: 16, fontSize: 13,
            color: "#c2410c", background: "#fff1e6",
            padding: 10, borderRadius: 8,
          }}>
            {message}
          </div>
        )}

        <p style={{ marginTop: 18, fontSize: 13, color: "#64748b", textAlign: "center" }}>
          {mode === "login" ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setMode(mode === "login" ? "signup" : "login")
              setMessage(null)
            }}
            style={{
              border: 0, background: "transparent",
              color: "#17365d", fontWeight: 700, cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            {mode === "login" ? "Create one" : "Sign in"}
          </button>
        </p>
      </div>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  height: 44,
  padding: "0 12px",
  borderRadius: 8,
  border: "1px solid #cbd5e1",
  fontSize: 15,
  color: "#0f172a",
}