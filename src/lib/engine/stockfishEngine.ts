import { Chess } from "chess.js";
import { AI_DIFFICULTIES, type AIDifficulty } from "@/types/chess";
import { pickFallbackEngineMove } from "./fallbackEngine";

class StockfishService {
  private worker: Worker | null = null;
  private ready = false;
  private initializing: Promise<boolean> | null = null;

  private async ensureWorker(): Promise<boolean> {
    if (typeof window === "undefined" || typeof Worker === "undefined") {
      return false;
    }
    if (this.worker && this.ready) {
      return true;
    }
    if (this.initializing) {
      return this.initializing;
    }

    this.initializing = new Promise<boolean>((resolve) => {
      try {
        const worker = new Worker("/stockfish/stockfish-nnue-16-single.js");
        const timeout = setTimeout(() => {
          worker.terminate();
          this.worker = null;
          this.ready = false;
          this.initializing = null;
          resolve(false);
        }, 4000);

        worker.onmessage = (event: MessageEvent<string>) => {
          const line = typeof event.data === "string" ? event.data : "";
          if (line.includes("uciok")) {
            worker.postMessage("isready");
          } else if (line.includes("readyok")) {
            clearTimeout(timeout);
            this.worker = worker;
            this.ready = true;
            this.initializing = null;
            resolve(true);
          }
        };

        worker.onerror = () => {
          clearTimeout(timeout);
          worker.terminate();
          this.worker = null;
          this.ready = false;
          this.initializing = null;
          resolve(false);
        };

        worker.postMessage("uci");
      } catch {
        this.initializing = null;
        resolve(false);
      }
    });

    return this.initializing;
  }

  public async getBestMove(fen: string, difficulty: AIDifficulty): Promise<string | null> {
    const chess = new Chess(fen);
    if (chess.isGameOver()) return null;

    const config = AI_DIFFICULTIES[difficulty];
    const hasStockfish = await this.ensureWorker();

    if (!hasStockfish || !this.worker) {
      return pickFallbackEngineMove(fen, difficulty);
    }

    return new Promise<string | null>((resolve) => {
      const worker = this.worker!;
      let settled = false;

      const finish = (uci: string | null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.removeEventListener("message", onMessage);

        // Verify returned move is strictly legal in chess.js
        if (uci) {
          try {
            const verify = new Chess(fen);
            const from = uci.slice(0, 2);
            const to = uci.slice(2, 4);
            const promotion = uci.length > 4 ? uci.slice(4, 5) : undefined;
            const res = verify.move({ from, to, promotion });
            if (res) {
              resolve(uci);
              return;
            }
          } catch {
            // Fall through to fallback
          }
        }
        resolve(pickFallbackEngineMove(fen, difficulty));
      };

      const timer = setTimeout(() => {
        try {
          worker.postMessage("stop");
        } catch {
          // ignore
        }
        finish(null);
      }, config.moveTimeMs + 2500);

      const onMessage = (event: MessageEvent<string>) => {
        const line = typeof event.data === "string" ? event.data : "";
        if (line.startsWith("bestmove ")) {
          const parts = line.split(/\s+/);
          const candidate = parts[1];
          if (!candidate || candidate === "(none)") {
            finish(null);
          } else {
            finish(candidate);
          }
        }
      };

      worker.addEventListener("message", onMessage);
      worker.postMessage(`setoption name Skill Level value ${config.stockfishSkill}`);
      worker.postMessage(`position fen ${fen}`);
      worker.postMessage(`go depth ${config.depth} movetime ${config.moveTimeMs}`);
    });
  }

  public dispose(): void {
    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
      this.ready = false;
      this.initializing = null;
    }
  }
}

export const stockfishEngine = new StockfishService();
