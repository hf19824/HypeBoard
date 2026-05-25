import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "register", type: "function", stateMutability: "nonpayable", inputs: [{ name: "name", type: "string" }, { name: "reason", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "hype", type: "function", stateMutability: "payable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getLeaderboard", type: "function", stateMutability: "view", inputs: [{ name: "count", type: "uint256" }], outputs: [{ name: "", type: "tuple[]", components: [{ name: "target", type: "address" }, { name: "name", type: "string" }, { name: "reason", type: "string" }, { name: "totalHype", type: "uint256" }, { name: "hypers", type: "uint256" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "hasEntry", type: "function", stateMutability: "view", inputs: [{ name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalEntries", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#f97316";

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"board" | "register">("board");
  const [name, setName] = useState("");
  const [reason, setReason] = useState("");
  const [hypeAmount, setHypeAmount] = useState("0.001");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalEntries" });
  const { data: board, refetch: refetchBoard } = useReadContract({ address: ADDR, abi: ABI, functionName: "getLeaderboard", args: [BigInt(20)] });
  const { data: registered } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasEntry", args: address ? [address] : undefined, query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchBoard(); setName(""); setReason(""); setTxHash(undefined); setTab("board"); } }, [isSuccess]);

  const entries = ((board as any[]) ?? []).sort((a: any, b: any) => Number(b.totalHype) - Number(a.totalHype));

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔥 HypeBoard</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} builders registered</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["board", "register"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "board" ? "🔥 Leaderboard" : "Register"}
            </button>
          ))}
        </div>

        {tab === "board" && (
          <div>
            {entries.map((e: any, i: number) => (
              <div key={i} style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontSize: 18, fontWeight: 700, color: i < 3 ? ["#fbbf24", "#94a3b8", "#fb923c"][i] : "#475569" }}>#{i + 1}</span>
                    <div>
                      <div style={{ fontWeight: 700, color: "#e2e8f0", fontSize: 14 }}>{e.name}</div>
                      <div style={{ fontSize: 11, color: "#64748b" }}>{shortAddr(e.target)}</div>
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: "#94a3b8" }}>{e.reason}</div>
                  <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{e.hypers.toString()} hypers</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ color: ACCENT, fontWeight: 700, fontSize: 15 }}>{formatUSDC(e.totalHype)}</div>
                  <div style={{ fontSize: 11, color: "#64748b" }}>USDC hyped</div>
                  {address && e.target.toLowerCase() !== address.toLowerCase() && (
                    <div style={{ display: "flex", gap: 4, marginTop: 6, alignItems: "center" }}>
                      <input value={hypeAmount} onChange={ev => setHypeAmount(ev.target.value)} type="number" step="0.001" style={{ width: 70, background: "#0f172a", border: "1px solid #334155", borderRadius: 4, padding: "3px 6px", color: "#e2e8f0", fontSize: 11 }} />
                      <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "hype", args: [BigInt(i)], value: parseEther(hypeAmount) }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "4px 10px", background: ACCENT, color: "#fff", border: "none", borderRadius: 4, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>🔥</button>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {entries.length === 0 && <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No one on the board yet. Register first!</div>}
          </div>
        )}

        {tab === "register" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> :
              registered ? <div style={{ textAlign: "center", color: "#4ade80", padding: 24 }}>✅ You are already on the HypeBoard!</div> : (
                <>
                  <input value={name} onChange={e => setName(e.target.value)} placeholder="Your name or handle" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box", marginBottom: 10 }} />
                  <textarea value={reason} onChange={e => setReason(e.target.value)} placeholder="Why should people hype you?" rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 14 }} />
                  <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "register", args: [name, reason] }, { onSuccess: h => setTxHash(h) })} disabled={!name || isPending} style={{ width: "100%", padding: 12, background: name ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: name ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                    {isPending ? "Registering..." : isSuccess ? "✅ Registered!" : "🔥 Join HypeBoard"}
                  </button>
                </>
              )
            }
          </div>
        )}
      </div>
    </div>
  );
}
