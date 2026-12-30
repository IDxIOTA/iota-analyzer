#!/usr/bin/env python3
"""
IOTA Analyzer — Stage 1 (€0/mo) Live Mainnet Snapshot Fetcher.

Collects live on-chain, DeFi, derivatives, ecosystem, and verified CEX custody
metrics into `data/snapshot.json` using Python 3.12 stdlib + PyYAML.

Hard Invariants:
  1. Strict Native Unit Rule: All native IOTA token quantities are divided by
     1e9 immediately upon ingest and expressed exclusively in whole `IOTA`
     (`*_iota` fields).
  2. Fault Isolation: Every upstream endpoint runs inside an isolated
     try/except block with latency & status logging under `meta.source_status`
     so a single degraded API never aborts the snapshot.
  3. Evidence-First Attribution: All Move package lineages, deployers, vaults,
     and CEX wallets are read from Git-versioned `registry/entities.yaml` and
     `registry/cex_wallets.yaml`.
"""

from __future__ import annotations

import json
import math
import os
import re
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

try:
    import yaml
except ImportError as exc:  # pragma: no cover
    raise SystemExit(
        "PyYAML is required (`pip install -r pipeline/requirements.txt`)."
    ) from exc


# ---------------------------------------------------------------------------
# Constants & Paths
# ---------------------------------------------------------------------------

REPO_ROOT = Path(__file__).resolve().parent.parent
ENV_PATH = REPO_ROOT / ".env"
ENTITIES_PATH = REPO_ROOT / "registry" / "entities.yaml"
CEX_WALLETS_PATH = REPO_ROOT / "registry" / "cex_wallets.yaml"
GENESIS_WHALES_PATH = REPO_ROOT / "registry" / "genesis_whales.yaml"
SENTIO_SQL_PATH = REPO_ROOT / "pipeline" / "sentio_queries.sql"
TIMELOCK_IOTA_STRUCT_TYPE = "0x2::timelock::TimeLock<0x2::balance::Balance<0x2::iota::IOTA>>"
OUTPUT_PATH = REPO_ROOT / "data" / "snapshot.json"
WEB_DIR = REPO_ROOT / "web"
WEB_SNAPSHOT_JSON_PATH = WEB_DIR / "data" / "snapshot.json"
WEB_SNAPSHOT_JS_PATH = WEB_DIR / "data" / "snapshot.js"
WEB_FEEDS_DIR = WEB_DIR / "feeds"

IOTA_RPC_URL = "https://api.mainnet.iota.cafe"
IOTA_GRAPHQL_URL = "https://graphql.mainnet.iota.cafe"
DEFILLAMA_CHAINS_URL = "https://api.llama.fi/v2/chains"
DEFILLAMA_PROTOCOLS_URL = "https://api.llama.fi/protocols"
DEFILLAMA_HIST_TVL_URL = "https://api.llama.fi/v2/historicalChainTvl/IOTA"
SENTIO_BASE_URL = "https://app.sentio.xyz/api/v1"
SENTIO_FALLBACK_OWNER = "idxiota"
SENTIO_FALLBACK_SLUG = "iota_dashboard"
GENESIS_DATE_UTC = "2025-05-05"

RAW_BASE_PER_IOTA = 1_000_000_000.0  # 1 IOTA = 10^9 raw base units
STABLECOIN_DECIMALS_DIVISOR = 1_000_000.0  # USDT0 & VUSD both use 6 decimals
HTTP_TIMEOUT_SEC = 25
SENTIO_HTTP_TIMEOUT_SEC = 120
USER_AGENT = "iota-analyzer/1.0 (+https://github.com/iota-analyzer)"
FORBIDDEN_UNIT_RE = re.compile(r"(?i)\b[nkmgt]iota\b|\bsmr\b")
LIVE_ENTITY_STATUSES = ("verified_live", "verified_live_pilot", "verified_live_shared_rail")

# Verified Direct-RPC DeFi Object IDs (Swirl stIOTA, TokenLabs vIOTA, Virtue VUSD 4 vaults)
SWIRL_NATIVE_POOL_ID = "0x02d641d7b021b1cd7a2c361ac35b415ae8263be0641f9475ec32af4b9d8a8056"
SWIRL_METADATA_ID = "0x8c25ec843c12fbfddc7e25d66869f8639e20021758cac1a3db0f6de3c9fda2ed"
TOKENLABS_NATIVE_POOL_ID = "0xb435fa61ee8d5473ab36de02c88756f8c74fcc031b4e3a2fe2a6647bb06b2872"
TOKENLABS_METADATA_ID = "0xb45b32d8d58c6499795036faa92b0561c6df089cdd4fc6ae8a0543981a698bf1"
VIRTUE_VAULT_SPECS = (
    ("IOTA", "0xaf306be8419cf059642acdba3b4e79a5ae893101ae62c8331cefede779ef48d5"),
    ("stIOTA", "0xc9cb494657425f350af0948b8509efdd621626922e9337fd65eb161ec33de259"),
    ("iBTC", "0xcc094d9e3b491b0c943bb18daf07a49bd951f34688f9610d90982de06fc0c5c9"),
    ("vIOTA", "0x53b6405d2672be1e73f8ddea1766dbda57f1fed677be58fbfedc9fdddaafdd26"),
)
POOLS_FINANCE_POOL_TYPE = (
    "0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332::amm_swap::Pool"
)
STIOTA_COIN_TYPE = (
    "0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c::cert::CERT"
)
VIOTA_COIN_TYPE = (
    "0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd::cert::CERT"
)
USDT0_COIN_TYPE = (
    "0x25afeacdd3b0e757ae40aa4b9852261003e1dffeeb37d2c4f2904bb809807ac9::usdt0::USDT0"
)
VUSD_COIN_TYPE = (
    "0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD"
)
IBTC_COIN_TYPE = (
    "0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::ibtc::IBTC"
)
VIRTUE_STABILITY_POOL_ID = "0x6101272394511caf38ce5a6d120d3b4d009b6efabae8faac43aa9ac938cec558"
IF_GATE_OBJECT_ID = "0x8569e38e05aedb137919fa5258d8d258d5eeaf8fc051efeef39d0d5d0f9e4b90"
IOTA_NAMES_PACKAGE_ID = "0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83"
IOTA_NAMES_REGISTRY_ID = "0xa14e5d0481a7aa346157078e6facba3cd895d97038cd87b9f2cc24b0c6102d75"
IOTA_NAMES_REGISTRY_DF_ID = "0xe19aa1823d01ecd7ce133a6553c0874b69ef23b820f87bf6bfe6e358e845992e"
IOTA_NAMES_TABLE_ID = "0xa773cef7d762871354f6ae19ad174dfb1153d2d247c4886ada0b5330b9543b57"
IOTA_NAMES_TREASURY_DF_ID = "0xca2376ddf90ebb835f42292a9aaaba79fbea0f0e11122c37709056321c5364e4"
IOTA_NAMES_PAYMENTS_PKG = "0x53d3d37f00949a1baad95fa4fca0b3d0d70ff6121be316f9e46d37c2d29c71eb"
IOTA_NAMES_AUCTION_PKG = "0x7f58de1c1a2664390d410382c8958098374baa0c6a937e2faac21ea783fe6824"
IOTA_NAMES_TRADEPORT_BID_PKG = "0xe6c41569ca8bed156b9e90c34eab3f2575c92755cafd0ce0fbfa475ad9ba29ed"
USDT0_OFT_PACKAGE_ID = "0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902"
IBTC_PACKAGE_ID = "0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54"
IDUNN_CORE_PACKAGE_ID = "0xbaa2f96c9426803b50aa7a59038cf1ff1fd7435fdb8250690d57d015e700c9db"
IDUNN_RULES_V1_PACKAGE_ID = "0x59cd7bb468406c4fc9fd4fa92d3d30e523d5071f2b109ea14d6a0e4a3de39f16"
IDUNN_RULES_PACKAGE_ID = "0xd866a69c7cd2fa170b980f171a5b48cafd88899b7ad9ff2dde9ab385384ea769"
IDUNN_POOL_ID = "0x7af7fc63bbc2e94f9b53027e664bb909a49f3a5f833b6c9d66f38bef7d17c4e5"
IDUNN_MANAGER_ID = "0xccee28fc28d4a86d43c93e5b8bc986bf82528695fba0dcae9d3c603a4f0dfe2d"
IDUNN_LAUNCH_DATE_UTC = "2026-11-29"
BALDUR_PACKAGE_ID = "0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d"
BALDUR_RULES_PACKAGE_ID = "0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177"
BALDUR_POOL_ID = "0xde93e723fc6792b76b1d645860b06147bfa7a08df6fa9ce477313099a30e70a2"
BALDUR_MANAGER_ID = "0xbac6271aff324074cfc36c8adbc06a413acaed2f3c10bf03afa0a44bdd343d05"
BALDUR_UPGRADE_LOCK_ID = "0xd7dad2c49f2a9b33912c1ec67cbcb90e38e36845efe07e17447f005f9f1e2c2c"
BALDUR_COIN_METADATA_ID = "0x18cd3adc24ca87f90bf8ad966f44fa4bfd53b0deccb66d47573f7e60c56e9833"
BALDUR_LAUNCH_DATE_UTC = "2026-12-20"
SWIRL_LAUNCH_DATE_UTC = "2025-05-06"
TOKENLABS_VIOTA_LAUNCH_DATE_UTC = "2026-02-02"
RM_TOP2_HALTED_ACCOUNTS: tuple[str, str] = (
    "0x976c30da30a9e9f0397f6b6f497effa4ce094012672bb72bd5dc68d7504b9835",
    "0xe7aa38d6b3a5918085d3f4fa2ffc65413e1b0ebe5d3a943493ffee46386f61de",
)
RM_PRIMARY_KNOWN_MARKETS: dict[str, str] = {
    "0x03d9f492be9ec3289c0ecbd5b60e9df3c8c74bb5fd51f697a2b85f065f51a9d5": "BTC-USDT",
    "0xc677aafef3f33649973c8d86acb0f929f54fe1a6168b200399b9465d9e0fd00c": "ETH-USDT",
    "0x16e576efa4a6f5e27380390c100196c91f89abc5e07307d0e342ed0e61823cd6": "XAUT-USDT",
    "0x7fa781f5e1d1da7165cf96e5a6898235f55f2d812dd429d3feed69ff776dfa70": "HYPE-USDT",
    "0xca22f2b22f8c16be70d29e5cc8434bedb778c51d6cb224b64c3ee7d152567936": "SOL-USDT",
    "0xc314a4bc10a6937259f74d480ced63f55add6de39b13b983eea74bbb319c6d98": "XRP-USDT",
    "0x0255d21d230632a4963ae67ba6e543f9d2a80b1d5a3069fd84da525124bfcd66": "ZEC-USDT",
    "0x8a7c11d4d1aa1383658eda14cca21be864fe21c911277d4fb2caeb0364f53e68": "BNB-USDT",
    "0x0bcb88ff6a2c7b394e2579bd0ef659d6344143f9d3e0dd8fb64e86300bc2f010": "NEAR-USDT",
    "0xd77974a7c47965d7cdbb7f13b238aecab4fa6d2d9995317fe05136d03c778114": "LIT-USDT",
    "0xe6bcdc29b032c00b3614c6d9236f601fb5a15670f1c9aa7aeab8ddee86fdba38": "ENA-USDT",
    "0x8def23de67380cb320decaa86398baad39e7744d07373a4f88e039fd827f4635": "XMR-USDT",
    "0x329b9ff754b79c03528a744d27ec49b207557835fbb85600779fb6be10814d7b": "NVDA-USDT",
}
RM_SECONDARY_KNOWN_MARKETS: dict[str, str] = {
    "0xe94ce3b855b733fff9b9c9043ce57b568a288c3b33bb02ac2e9bfd6c11f728fc": "BTC-USDT",
}
POOLS_IOTA_VUSD_POOL_ID = "0xb768e68c0337a58d8b769f6c270f0b17541f5a5952d9fd9bae1fa909027ce756"
KNOWN_GAS_SPONSOR_MAP: dict[str, tuple[str, str, str]] = {
    "0x7f3a56d6dbd113161b4ac9f09c3b43861c1903585b669e430ce6010742b4745a": ("REAL Markets (Primary Sequencer)", "real-markets-primary", "hft_perps"),
    "0x1d236c9d37b82ab1039db24ede4d97640fe80472f2203fdd7611401abb6be8a7": ("REAL Markets / Pyth Lazer Oracle #1", "real-markets-primary", "hft_perps"),
    "0x925046bab54ad35cee11727fa081aa44e66a5c4042f320d1d616bba6380e3e4e": ("REAL Markets / Pyth Lazer Oracle #2", "real-markets-primary", "hft_perps"),
    "0x424bed6f5aa204af36ac3b6a977f394aea8f74ece3dde98efb36a596d60f256a": ("REAL Markets Onboarding / LZ Worker", "real-markets-primary", "hft_perps"),
    "0x0c072d9a429ddb51ac41a56f299e45be2329088a6ba8bcbe21885ae1dc7f631a": ("REAL Markets Secondary Oracle #1", "real-markets-secondary", "hft_perps"),
    "0xca3c490a77a37a36ffe4d6b75bb301756dc26a6d672cd7053730641eb21214cb": ("REAL Markets Secondary Oracle #2", "real-markets-secondary", "hft_perps"),
    "0xfdf2ae9efda65fed9645b7b8f2a310ad0409b2d2ffeda92128af103c1f46f871": ("REAL Markets Secondary Sequencer", "real-markets-secondary", "hft_perps"),
    "0x0cd1f6bc9df4b2c5b333abea246e9b0614a96f5912f1a05e0e9cd409d8e6e847": ("Legacy: aylab_3 (Dormant since Dec 2025)", "legacy-aylab-3", "legacy_campaign"),
    "0x8baddf7f94952e86e995dc4f55f7095ae939d743544aa17b3f84010bdf74d15a": ("Legacy: aylab_1 (Dormant since Dec 2025)", "legacy-aylab-1", "legacy_campaign"),
    "0x3297473eaf80e2a6e26c7ec219d5af2392af05ec01402290b05d5dee1b9d0551": ("Legacy: free_nft (Dormant since Mar 2026)", "legacy-free-nft", "legacy_campaign"),
    "0xbb5627eecdc1ca37bf84dfbe1e4e66b4ccceb6babe0dab56d4a6325408411693": ("Legacy: otterfly_2 (Dormant since Aug 2025)", "legacy-otterfly-2", "legacy_campaign"),
    "0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4": ("TuringCerts v2 Sponsor #1", "turingcerts", "real_world"),
    "0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710": ("TuringCerts v2 Sponsor #2", "turingcerts", "real_world"),
    "0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3": ("TWIN Era 2 Gas Sponsor", "twin-immutable-proof", "real_world"),
    "0xaed2e120e9de1dbf9d2b5a1547f2535cbe3a3393d71edb31b2c126faf100c99f": ("wot.id Active Gas Sponsor", "wot-id", "real_world"),
    "0x45745c3d1ef637cb8c920e2bbc8b05ae2f8dbeb28fd6fb601aea92a31f35408f": ("wot.id Legacy Gas Sponsor", "wot-id", "real_world"),
    "0x7bf476fae029732ba7d222a0fba228b876ced601d588ed23762a8cc10247c0f7": ("ObjectID Gas Sponsor", "objectid", "real_world"),
    "0x9dec0aa69cd66bd3194572c112ce93efc0fa0f8d38a782958025922ceae2f904": ("ObjectID v2 Sponsor (DLT.GREEN / NXC)", "objectid", "real_world"),
    "0xb7ed4b1c834d62ca51aff0599400dbc7988bf6aa25b8e983eb0f90bd63715c0d": ("Otomorph Digital Car Passport Sponsor", "otomorph-car-nft", "real_world"),
    "0x97da00775075932d68d7e8cd08cc0477a17d99eff21d87789f64a2b4a89a084f": ("REAL Markets Secondary Whitelist Sponsor", "real-markets-secondary", "hft_perps"),
    "0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7": ("IncucaiID Argentina Gas Sponsor", "incucai-id", "real_world"),
    "0x46365ba3a2eab8639d41f8ff2be3adf50e384db5c7d81b0d726bfea5674fb3f5": ("Orobo (EU DPP) Gas Sponsor", "orobo", "real_world"),
    "0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803": ("IOTA Trade Finance Gas Sponsor", "iota-trade-finance", "real_world"),
    "0xf67025a4979d8be4cf201a692b894849d85c92bbdb5159ad9bfccf0a8369723c": ("Seedlot Lake Toba Gas Sponsor", "seedlot", "real_world"),
}
LZ_EID_NAMES: dict[int, str] = {
    30101: "Ethereum Mainnet",
    30102: "BNB Chain",
    30106: "Avalanche",
    30109: "Polygon",
    30110: "Arbitrum",
    30111: "Optimism",
    30168: "Solana",
    30184: "Base",
}
POOLS_MINOR_COIN_META: dict[str, tuple[str, int]] = {
    "0x1ec64aa5356180866521292ebefb778a16e2852380ff6425784ebc62fc98463f::cyb::CYB": ("CYB", 6),
    "0x3ba7f4c86ae98e41b8b8d6f1a83f61b8fbfa1b4b22915cd662d1f8dd6b646d5a::barba::BARBA": ("BRA", 6),
    "0x95690908e995c79033b9d392680cfb43f39fc344e79a6c6845dc23334bb3ebd2::irt::IRT": ("IRT", 9),
    "0xa7429bdb969244eda9819967ddff9476409ddf7929a55cefd0fd125b5d2bb2f0::iotal::IOTAL": ("IOTAL", 9),
    "0xb63c04714082f9edb86b4b8fd07f89f0afebb9e6a96dd1a360a810e17691b674::tln_token::TLN_TOKEN": ("TLN", 9),
}


def load_dotenv_silent(env_path: Path = ENV_PATH) -> None:
    """Silently load key=value pairs from local .env into os.environ if unset."""
    if not env_path.exists():
        return
    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = val


def redact_secret(text: str, secret: str) -> str:
    """Scrub any accidental occurrence of a secret value from text."""
    if secret and secret in text:
        return text.replace(secret, "[REDACTED]")
    return text


# ---------------------------------------------------------------------------
# Unit Normalization & HTTP Helpers
# ---------------------------------------------------------------------------


def to_iota(raw_value: int | str | float | None) -> float:
    """Immediately normalize raw 10^-9 integer base units to whole IOTA."""
    if raw_value is None:
        return 0.0
    return float(int(raw_value)) / RAW_BASE_PER_IOTA


def to_usd_6dec(raw_value: int | str | float | None) -> float:
    """Normalize 6-decimal stablecoin base units (USDT0, VUSD) to USD."""
    if raw_value is None:
        return 0.0
    return float(int(raw_value)) / STABLECOIN_DECIMALS_DIVISOR


def round_or_none(val: float | None, digits: int = 4) -> float | None:
    return None if val is None else round(val, digits)


def compact_num(val: float | int | None, digits: int = 2) -> int | float:
    """Round float concisely and return int 0 (or whole int when exact) to keep JSON lean."""
    if val is None:
        return 0
    r = round(float(val), digits)
    if r == 0:
        return 0
    if digits == 0 or r.is_integer():
        return int(r)
    return r


def format_iso_utc(ts: str | None) -> str | None:
    """Normalize Sentio/GraphQL timestamps to clean ISO-8601 UTC (`YYYY-MM-DDTHH:MM:SSZ`)."""
    if not ts:
        return None
    clean = str(ts).strip()
    if not clean or clean.startswith("1970-01-01"):
        return None
    if " " in clean and "T" not in clean:
        clean = clean.replace(" ", "T", 1)
    if "." in clean:
        head, tail = clean.split(".", 1)
        clean = head + ("Z" if tail.endswith("Z") or "+" not in tail else "")
    if not clean.endswith("Z") and "+" not in clean:
        clean += "Z"
    return clean


def parse_iso_utc(ts: str | None) -> datetime | None:
    if not ts:
        return None
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))


def normalize_addr(addr: str | None) -> str:
    """Normalize a Move/IOTA hex address to lowercase 0x + 64 hex characters."""
    if not addr:
        return ""
    clean = addr.strip().lower()
    if clean.startswith("0x"):
        clean = clean[2:]
    return "0x" + clean.zfill(64)


def http_json(
    url: str,
    payload: dict[str, Any] | None = None,
    headers: dict[str, str] | None = None,
    timeout: int = HTTP_TIMEOUT_SEC,
) -> Any:
    req_headers = {"User-Agent": USER_AGENT, "Accept": "application/json"}
    if headers:
        req_headers.update(headers)
    data = None
    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        req_headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=req_headers)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


def iota_rpc(method: str, params: list[Any]) -> Any:
    body = {"jsonrpc": "2.0", "id": 1, "method": method, "params": params}
    resp = http_json(IOTA_RPC_URL, payload=body)
    if "error" in resp:
        raise RuntimeError(f"RPC {method} error: {resp['error']}")
    return resp["result"]


def iota_graphql(query: str, variables: dict[str, Any] | None = None) -> dict[str, Any]:
    payload: dict[str, Any] = {"query": query}
    if variables is not None:
        payload["variables"] = variables
    resp = http_json(IOTA_GRAPHQL_URL, payload=payload)
    if resp.get("errors"):
        raise RuntimeError(f"GraphQL errors: {resp['errors']}")
    return resp["data"]


def timed_call(source_status: dict[str, Any], name: str, fn) -> Any:
    t0 = time.perf_counter()
    try:
        result = fn()
        source_status[name] = {
            "status": "ok",
            "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
        }
        return result
    except Exception as exc:  # noqa: BLE001
        source_status[name] = {
            "status": "error",
            "latency_ms": round((time.perf_counter() - t0) * 1000, 1),
            "error": str(exc),
        }
        return None


# ---------------------------------------------------------------------------
# Registry Loading
# ---------------------------------------------------------------------------


def load_registries() -> tuple[dict[str, Any], dict[str, Any], dict[str, dict[str, Any]], dict[str, dict[str, Any]]]:
    entities_doc = yaml.safe_load(ENTITIES_PATH.read_text(encoding="utf-8"))
    cex_doc = yaml.safe_load(CEX_WALLETS_PATH.read_text(encoding="utf-8"))

    pkg_index: dict[str, dict[str, Any]] = {}
    deployer_index: dict[str, dict[str, Any]] = {}

    for ent in entities_doc.get("entities", []):
        for pkg in ent.get("packages") or []:
            addr = normalize_addr(pkg.get("address"))
            if addr:
                pkg_index[addr] = ent
        if ent.get("tracking_mode") == "by_deployer":
            for dep in ent.get("deployers") or []:
                deployer_index[normalize_addr(dep)] = ent

    return entities_doc, cex_doc, pkg_index, deployer_index


def load_genesis_whales() -> dict[str, Any]:
    if not GENESIS_WHALES_PATH.exists():
        return {"wallets": []}
    return yaml.safe_load(GENESIS_WHALES_PATH.read_text(encoding="utf-8")) or {"wallets": []}


def build_shared_rail_rules(entities_doc: dict[str, Any]) -> list[dict[str, Any]]:
    """Build normalized shared-rail matching rules from registry/entities.yaml."""
    rules: list[dict[str, Any]] = []
    for ent in entities_doc.get("entities", []):
        if ent.get("entity_group") == "system":
            continue
        if ent.get("status") not in LIVE_ENTITY_STATUSES:
            continue
        sr_pkgs = {normalize_addr(p) for p in (ent.get("shared_rail_packages") or []) if p}
        sr_senders = {normalize_addr(s) for s in (ent.get("shared_rail_senders") or []) if s}
        sr_sponsors = {normalize_addr(s) for s in (ent.get("shared_rail_sponsors") or []) if s}
        sr_excluded = {normalize_addr(s) for s in (ent.get("shared_rail_excluded_senders") or []) if s}
        if sr_pkgs and (sr_senders or sr_sponsors):
            rules.append(
                {
                    "entity": ent,
                    "packages": sr_pkgs,
                    "senders": sr_senders,
                    "sponsors": sr_sponsors,
                    "excluded_senders": sr_excluded,
                }
            )
    return rules


def build_entity_directory(
    all_entities: list[dict[str, Any]],
    salus_dynamic_count: int | None = None,
    dynamic_pkg_counts: dict[str, int] | None = None,
    jumbo_anchor_telemetry: dict[str, Any] | None = None,
) -> dict[str, dict[str, Any]]:
    """Expose compact institutional-grade dossiers (`rich_meta`) keyed by entity_id."""
    directory: dict[str, dict[str, Any]] = {}
    for ent in all_entities:
        if ent.get("entity_group") == "system":
            continue
        eid = str(ent["id"])
        pkgs_compact = []
        for p in ent.get("packages") or []:
            addr = normalize_addr(p.get("address"))
            if not addr:
                continue
            item: dict[str, Any] = {"address": addr}
            if p.get("version") is not None:
                item["version"] = p["version"]
            if p.get("role"):
                item["role"] = str(p["role"])
            if p.get("modules"):
                item["modules"] = [str(m) for m in p["modules"]]
            pkgs_compact.append(item)

        rich_meta: dict[str, Any] = {
            "long_description": str(
                ent.get("long_description")
                or ent.get("notes")
                or ent.get("short_description")
                or ""
            ),
            "use_case": str(ent.get("use_case") or ""),
            "attribution_method": str(ent.get("attribution_method") or ""),
            "links": [
                {"label": str(lnk.get("label") or ""), "url": str(lnk.get("url") or "")}
                for lnk in (ent.get("links") or [])
                if lnk.get("url")
            ],
            "sample_tx_digests": [
                {
                    "label": str(tx.get("label") or ""),
                    "digest": str(tx.get("digest") or ""),
                    "date_utc": str(tx.get("date_utc") or ""),
                }
                for tx in (ent.get("sample_tx_digests") or [])
                if tx.get("digest")
            ],
            "key_objects": [
                {
                    "label": str(ko.get("label") or ""),
                    "object_id": normalize_addr(ko.get("object_id")),
                }
                for ko in (ent.get("key_objects") or [])
                if ko.get("object_id")
            ],
            "packages": pkgs_compact,
            "deployers": [normalize_addr(d) for d in (ent.get("deployers") or []) if d],
        }
        for opt_k in (
            "gas_sponsors",
            "shared_rail_sponsors",
            "shared_rail_senders",
            "shared_rail_packages",
        ):
            vals = [normalize_addr(x) for x in (ent.get(opt_k) or []) if x]
            if vals:
                rich_meta[opt_k] = vals
        if ent.get("depends_on"):
            rich_meta["depends_on"] = [str(x) for x in ent["depends_on"]]
        if ent.get("abi_signature"):
            rich_meta["abi_signature"] = ent["abi_signature"]
        if ent.get("case_study"):
            rich_meta["case_study"] = ent["case_study"]
        if ent.get("watchlist_2027"):
            rich_meta["watchlist_2027"] = ent["watchlist_2027"]
        if dynamic_pkg_counts and eid in dynamic_pkg_counts:
            rich_meta["dynamic_packages_tracked"] = int(dynamic_pkg_counts[eid])
        elif eid == "salus-platform" and salus_dynamic_count is not None:
            rich_meta["dynamic_packages_tracked"] = int(salus_dynamic_count)

        dir_entry: dict[str, Any] = {
            "id": eid,
            "name": str(ent["name"]),
            "entity_group": str(ent.get("entity_group") or ""),
            "category": str(ent.get("category") or ""),
            "status": str(ent.get("status") or ""),
            "tracking_mode": str(ent.get("tracking_mode") or ""),
            "short_description": str(ent.get("short_description") or ""),
            "rich_meta": rich_meta,
        }
        if ent.get("case_study"):
            dir_entry["case_study"] = ent["case_study"]
        if ent.get("watchlist_2027"):
            dir_entry["watchlist_2027"] = ent["watchlist_2027"]
        if ent.get("abi_signature"):
            dir_entry["abi_signature"] = ent["abi_signature"]
        if eid == "jumbo-block" and jumbo_anchor_telemetry is not None:
            dir_entry["anchor_telemetry"] = jumbo_anchor_telemetry
        directory[eid] = dir_entry
    return directory


# ---------------------------------------------------------------------------
# Fetcher 1: IOTA Mainnet JSON-RPC (System State, Validators, Supplies, Vaults)
# ---------------------------------------------------------------------------


def compute_nakamoto(values: list[float], threshold_fraction: float = 1.0 / 3.0) -> int:
    """Minimum number of top entities strictly exceeding threshold_fraction of total."""
    total = sum(values)
    if total <= 0:
        return 0
    cutoff = total * threshold_fraction
    acc = 0.0
    for idx, val in enumerate(sorted(values, reverse=True), start=1):
        acc += val
        if acc > cutoff:
            return idx
    return len(values)


def _fetch_one_whale_rpc(addr: str) -> tuple[str, dict[str, float]]:
    """Fetch liquid, staked, and timelocked (staked + unstaked TimeLock objects) IOTA."""
    bal_res = iota_rpc("iotax_getBalance", [addr, "0x2::iota::IOTA"])
    stakes_res = iota_rpc("iotax_getStakes", [addr])
    tl_stakes_res = iota_rpc("iotax_getTimelockedStakes", [addr])

    liquid_iota = to_iota(bal_res.get("totalBalance", 0))
    staked_iota = sum(
        to_iota(s.get("principal", 0))
        for pool in (stakes_res or [])
        for s in (pool.get("stakes") or [])
    )
    tl_staked_iota = sum(
        to_iota(s.get("principal", 0))
        for pool in (tl_stakes_res or [])
        for s in (pool.get("stakes") or [])
    )

    tl_unstaked_iota = 0.0
    cursor: str | None = None
    for _ in range(25):  # safety cap on pages (25 * 50 = 1,250 objects)
        tl_objs = iota_rpc(
            "iotax_getOwnedObjects",
            [
                addr,
                {
                    "filter": {"StructType": TIMELOCK_IOTA_STRUCT_TYPE},
                    "options": {"showContent": True},
                },
                cursor,
                50,
            ],
        )
        for obj in (tl_objs or {}).get("data") or []:
            fields = ((obj.get("data") or {}).get("content") or {}).get("fields") or {}
            locked = fields.get("locked")
            if isinstance(locked, dict):
                locked = (locked.get("fields") or {}).get("value", 0)
            tl_unstaked_iota += to_iota(locked)
        if not (tl_objs or {}).get("hasNextPage"):
            break
        cursor = (tl_objs or {}).get("nextCursor")

    return addr, {
        "liquid_iota": round(liquid_iota, 4),
        "staked_iota": round(staked_iota, 4),
        "timelocked_iota": round(tl_staked_iota + tl_unstaked_iota, 4),
    }


def fetch_rpc_core(
    entities_doc: dict[str, Any],
    cex_doc: dict[str, Any],
    genesis_whales_doc: dict[str, Any] | None = None,
) -> dict[str, Any]:
    sys_state = iota_rpc("iotax_getLatestIotaSystemState", [])
    val_apys_raw = iota_rpc("iotax_getValidatorsApy", [])
    circ_supply_raw = iota_rpc("iotax_getCirculatingSupply", [])
    vusd_supply_raw = iota_rpc(
        "iotax_getTotalSupply",
        ["0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD"],
    )
    try:
        ibtc_supply_raw = iota_rpc("iotax_getTotalSupply", [IBTC_COIN_TYPE])
        ibtc_supply_val = round(float(int((ibtc_supply_raw or {}).get("value", 0))) / 1e10, 10)
    except Exception:  # noqa: BLE001
        ibtc_supply_val = None

    # Locate shared object IDs from registry/entities.yaml
    ent_by_id = {e["id"]: e for e in entities_doc.get("entities", [])}
    usdt0_oft_id = ent_by_id["usdt0"]["shared_objects"]["oft_shared_object"]
    rm_primary_vault_id = ent_by_id["real-markets-primary"]["shared_objects"]["usdt0_vault"]
    rm_secondary_vault_id = ent_by_id["real-markets-secondary"]["shared_objects"]["usdt0_vault"]

    usdt0_oft_obj = iota_rpc("iota_getObject", [usdt0_oft_id, {"showContent": True}])
    rm_primary_obj = iota_rpc("iota_getObject", [rm_primary_vault_id, {"showContent": True}])
    rm_secondary_obj = iota_rpc("iota_getObject", [rm_secondary_vault_id, {"showContent": True}])

    usdt0_raw_supply = (
        usdt0_oft_obj["data"]["content"]["fields"]["treasury"]["fields"]["treasury_cap"]["fields"][
            "total_supply"
        ]["fields"]["value"]
    )
    rm_primary_usdt0 = to_usd_6dec(
        rm_primary_obj["data"]["content"]["fields"]["balance"]["fields"]["value"]
        if isinstance(rm_primary_obj["data"]["content"]["fields"]["balance"], dict)
        else rm_primary_obj["data"]["content"]["fields"]["balance"]
    )
    rm_secondary_usdt0 = to_usd_6dec(
        rm_secondary_obj["data"]["content"]["fields"]["balance"]["fields"]["value"]
        if isinstance(rm_secondary_obj["data"]["content"]["fields"]["balance"], dict)
        else rm_secondary_obj["data"]["content"]["fields"]["balance"]
    )

    # Verified Named CEX + Unattributed Cluster wallet liquid IOTA balances (parallel RPC)
    tracked_wallet_addrs: list[str] = []
    seen_wallet_addrs: set[str] = set()
    for exch in cex_doc.get("exchanges", []):
        if exch.get("status") not in ("verified_live", "partial_legacy_only"):
            continue
        for w in exch.get("wallets", []):
            addr = w["address"]
            if addr not in seen_wallet_addrs:
                seen_wallet_addrs.add(addr)
                tracked_wallet_addrs.append(addr)
    for cl in cex_doc.get("unattributed_clusters", []):
        for w in cl.get("wallets", []):
            addr = w["address"]
            if addr not in seen_wallet_addrs:
                seen_wallet_addrs.add(addr)
                tracked_wallet_addrs.append(addr)

    def _fetch_one_balance(addr: str) -> tuple[str, float]:
        bal_res = iota_rpc("iotax_getBalance", [addr, "0x2::iota::IOTA"])
        return addr, to_iota(bal_res.get("totalBalance", 0))

    cex_balances: dict[str, float] = {}
    if tracked_wallet_addrs:
        with ThreadPoolExecutor(max_workers=6) as executor:
            for addr, bal_iota in executor.map(_fetch_one_balance, tracked_wallet_addrs):
                cex_balances[addr] = bal_iota

    # Verified Non-CEX Genesis Whales, Timelocks & Large Stakers (parallel RPC)
    whale_addrs = list(
        dict.fromkeys(
            str(w["address"]).strip().lower()
            for w in ((genesis_whales_doc or {}).get("wallets") or [])
            if w.get("address")
        )
    )
    whale_balances: dict[str, dict[str, float]] = {}
    if whale_addrs:
        with ThreadPoolExecutor(max_workers=6) as executor:
            for addr, w_bal in executor.map(_fetch_one_whale_rpc, whale_addrs):
                whale_balances[addr] = w_bal

    # Process 60 active validators + APYs
    apy_map = {
        normalize_addr(item["address"]): float(item["apy"]) * 100.0
        for item in val_apys_raw.get("apys", [])
    }

    validators_raw = sys_state.get("activeValidators", [])
    total_staked_iota = to_iota(sys_state.get("totalStake", 0))
    total_voting_power = sum(int(v.get("votingPower", 0)) for v in validators_raw)

    validators: list[dict[str, Any]] = []
    weighted_apy_num = 0.0
    weighted_apy_den = 0.0

    for v in validators_raw:
        addr = normalize_addr(v.get("iotaAddress"))
        staked_iota = to_iota(v.get("stakingPoolIotaBalance", 0))
        vp = int(v.get("votingPower", 0))
        comm_pct = float(int(v.get("commissionRate", 0))) / 100.0
        apy_pct = apy_map.get(addr)
        if apy_pct is not None and staked_iota > 0:
            weighted_apy_num += apy_pct * staked_iota
            weighted_apy_den += staked_iota
        validators.append(
            {
                "name": v.get("name", ""),
                "address": addr,
                "staked_iota": round(staked_iota, 2),
                "stake_share_pct": round((staked_iota / total_staked_iota) * 100.0, 4)
                if total_staked_iota > 0
                else 0.0,
                "voting_power": vp,
                "voting_power_share_pct": round((vp / total_voting_power) * 100.0, 4)
                if total_voting_power > 0
                else 0.0,
                "commission_rate_pct": round(comm_pct, 2),
                "apy_pct": round(apy_pct, 4) if apy_pct is not None else None,
            }
        )

    validators_by_stake = sorted(validators, key=lambda x: x["staked_iota"], reverse=True)
    validators_ranked = [
        {"rank": idx, **val} for idx, val in enumerate(validators_by_stake, start=1)
    ]
    top_10 = [dict(v) for v in validators_ranked[:10]]

    valid_apys = [v["apy_pct"] for v in validators if v["apy_pct"] is not None]
    stake_weighted_apy_pct = (weighted_apy_num / weighted_apy_den) if weighted_apy_den > 0 else None

    total_supply_iota = to_iota(sys_state.get("iotaTotalSupply", 0))
    circ_supply_iota = to_iota(circ_supply_raw.get("value", 0))
    circ_pct = float(circ_supply_raw.get("circulatingSupplyPercentage", 0.0)) * 100.0

    epoch_start_ms = int(sys_state.get("epochStartTimestampMs", 0))
    epoch_start_utc = (
        datetime.fromtimestamp(epoch_start_ms / 1000.0, tz=timezone.utc).strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        )
        if epoch_start_ms > 0
        else None
    )

    return {
        "current_epoch": {
            "epoch_id": int(sys_state["epoch"]),
            "start_timestamp_utc": epoch_start_utc,
            "epoch_duration_ms": int(sys_state.get("epochDurationMs", 86400000)),
            "reference_gas_price_iota": to_iota(sys_state.get("referenceGasPrice", 0)),
            "active_validator_count": len(validators),
            "protocol_version": int(sys_state.get("protocolVersion", 0)),
            "safe_mode": bool(sys_state.get("safeMode", False)),
        },
        "supply": {
            "total_supply_iota": round(total_supply_iota, 4),
            "circulating_supply_iota": round(circ_supply_iota, 4),
            "circulating_supply_pct": round(circ_pct, 4),
            "non_circulating_iota": round(total_supply_iota - circ_supply_iota, 4),
            "total_staked_iota": round(total_staked_iota, 4),
            "staking_ratio_of_total_pct": round((total_staked_iota / total_supply_iota) * 100.0, 4)
            if total_supply_iota > 0
            else 0.0,
            "staking_ratio_of_circulating_pct": round(
                (total_staked_iota / circ_supply_iota) * 100.0, 4
            )
            if circ_supply_iota > 0
            else 0.0,
            "at_checkpoint": int(circ_supply_raw.get("atCheckpoint", 0)),
        },
        "storage_fund": {
            "total_locked_iota": round(
                to_iota(sys_state.get("storageFundTotalObjectStorageRebates", 0)), 4
            ),
            "non_refundable_iota": round(
                to_iota(sys_state.get("storageFundNonRefundableBalance", 0)), 4
            ),
        },
        "staking_and_decentralization": {
            "active_validator_count": len(validators),
            "total_staked_iota": round(total_staked_iota, 4),
            "total_voting_power": total_voting_power,
            "stake_weighted_apy_pct": round_or_none(stake_weighted_apy_pct, 4),
            "median_apy_pct": round(statistics.median(valid_apys), 4) if valid_apys else None,
            "min_apy_pct": round(min(valid_apys), 4) if valid_apys else None,
            "max_apy_pct": round(max(valid_apys), 4) if valid_apys else None,
            "nakamoto_voting_power": compute_nakamoto(
                [float(v["voting_power"]) for v in validators], 1.0 / 3.0
            ),
            "nakamoto_stake": compute_nakamoto(
                [float(v["staked_iota"]) for v in validators], 1.0 / 3.0
            ),
            "nakamoto_50pct_voting_power": compute_nakamoto(
                [float(v["voting_power"]) for v in validators], 0.5
            ),
            "nakamoto_50pct_stake": compute_nakamoto(
                [float(v["staked_iota"]) for v in validators], 0.5
            ),
            "validators": validators_ranked,
            "top_10_validators": top_10,
        },
        "onchain_stablecoins_and_vaults": {
            "usdt0_supply_usd": round(to_usd_6dec(usdt0_raw_supply), 2),
            "usdt0_oft_object_id": usdt0_oft_id,
            "vusd_supply_usd": round(to_usd_6dec(vusd_supply_raw.get("value", 0)), 2),
            "ibtc_supply_ibtc": ibtc_supply_val,
            "real_markets_primary_vault_id": rm_primary_vault_id,
            "real_markets_primary_vault_usdt0_usd": round(rm_primary_usdt0, 2),
            "real_markets_secondary_vault_id": rm_secondary_vault_id,
            "real_markets_secondary_vault_usdt0_usd": round(rm_secondary_usdt0, 2),
        },
        "cex_wallet_balances_iota": cex_balances,
        "genesis_whale_balances_iota": whale_balances,
    }


# ---------------------------------------------------------------------------
# Fetcher 1B: Direct-RPC DeFi Protocols (Swirl, TokenLabs, Virtue) & BTC Spot
# ---------------------------------------------------------------------------


def _import_collector(module_name: str) -> Any:
    """Import sibling collector module whether run as `python pipeline/fetch_snapshot.py` or package."""
    try:
        return __import__(f"collectors.{module_name}", fromlist=[module_name])
    except ImportError:
        return __import__(f"pipeline.collectors.{module_name}", fromlist=[module_name])


def fetch_btc_reference_price_usd() -> float:
    """Fetch live BTC/USD reference price via geo-block-free 5-tier waterfall (OKX->Bitfinex->KuCoin->Gate.io->DefiLlama)."""
    mvl = _import_collector("macro_validators_live")
    return float(mvl.fetch_iota_spot_price("BTC")["price_usd"])


def fetch_defi_direct_rpc() -> dict[str, Any]:
    """Read Swirl (stIOTA), TokenLabs (vIOTA), Idunn/Baldur pools, Virtue 4 vaults + StabilityPool, and IF Gate in ONE batched RPC call."""
    checked_at_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    obj_ids = [
        SWIRL_NATIVE_POOL_ID,
        SWIRL_METADATA_ID,
        TOKENLABS_NATIVE_POOL_ID,
        TOKENLABS_METADATA_ID,
        IDUNN_POOL_ID,
        BALDUR_POOL_ID,
        VIRTUE_STABILITY_POOL_ID,
        IF_GATE_OBJECT_ID,
    ] + [vid for _, vid in VIRTUE_VAULT_SPECS]
    raw_objs = iota_rpc("iota_multiGetObjects", [obj_ids, {"showContent": True, "showType": True}])
    by_id: dict[str, dict[str, Any]] = {}
    for item in raw_objs or []:
        data = item.get("data") or {}
        oid = normalize_addr(data.get("objectId"))
        if oid:
            by_id[oid] = data

    def _fields(oid: str) -> dict[str, Any]:
        return ((by_id.get(normalize_addr(oid)) or {}).get("content") or {}).get("fields") or {}

    def _supply_val(meta_fields: dict[str, Any]) -> float:
        ts = meta_fields.get("total_supply")
        if isinstance(ts, dict):
            ts = (ts.get("fields") or {}).get("value", 0)
        return to_iota(ts)

    def _unwrap_val(raw_v: Any) -> int:
        if isinstance(raw_v, dict):
            raw_v = (raw_v.get("fields") or {}).get("value", 0)
        return int(raw_v or 0)

    def _parse_idunn_pool(
        pool_id: str,
        symbol: str,
        core_pkg: str,
        rules_pkg: str,
        manager_id: str,
        launch_ymd: str,
        strategy: str,
    ) -> dict[str, Any]:
        pf = _fields(pool_id)
        tot_iota = to_iota(pf.get("total_iota", 0))
        treas = (pf.get("treasury") or {}).get("fields") or {}
        sup = _supply_val(treas)
        rate = (tot_iota / sup) if sup > 0 else 1.0
        slots = pf.get("slots") or []
        return {
            "symbol": symbol,
            "core_package_id": core_pkg,
            "rules_package_id": rules_pkg,
            "pool_object_id": pool_id,
            "manager_object_id": manager_id,
            "launch_date_utc": launch_ymd,
            "strategy": strategy,
            "total_staked_iota": round(tot_iota, 4),
            "token_supply": round(sup, 4),
            "exchange_rate_iota": round(rate, 6),
            "validator_slots": len(slots) if isinstance(slots, list) else 0,
            "last_refresh_epoch": int(pf.get("last_refresh_epoch") or 0),
            "fee_recipient": normalize_addr(pf.get("fee_recipient")),
            "reward_fee_pct": 1.0,
            "instant_exit_fee_pct": 0.1,
            "checked_at_utc": checked_at_utc,
            "iotascan_url": f"https://iotascan.com/mainnet/object/{pool_id}",
        }

    idunn_pool = _parse_idunn_pool(
        IDUNN_POOL_ID,
        "IDUNN",
        IDUNN_CORE_PACKAGE_ID,
        IDUNN_RULES_PACKAGE_ID,
        IDUNN_MANAGER_ID,
        IDUNN_LAUNCH_DATE_UTC,
        "Top 10 validators by trailing 7-epoch yield (+0.5pp hysteresis)",
    )
    baldur_pool = _parse_idunn_pool(
        BALDUR_POOL_ID,
        "BALDUR",
        BALDUR_PACKAGE_ID,
        BALDUR_RULES_PACKAGE_ID,
        BALDUR_MANAGER_ID,
        BALDUR_LAUNCH_DATE_UTC,
        "Fixed shares across 7 ecosystem-support validator groups (20 slots, 34 rules)",
    )

    # Swirl (stIOTA)
    sw_pool = _fields(SWIRL_NATIVE_POOL_ID)
    sw_meta = _fields(SWIRL_METADATA_ID)
    sw_staked = to_iota(sw_pool.get("total_staked", 0))
    sw_rewards = to_iota(sw_pool.get("total_rewards", 0))
    sw_collected = to_iota(sw_pool.get("collected_rewards", 0))
    sw_pending = to_iota(sw_pool.get("pending", 0))
    sw_underlying = max(0.0, sw_staked + sw_rewards - sw_collected + sw_pending)
    sw_supply = _supply_val(sw_meta)
    sw_rate = (sw_underlying / sw_supply) if sw_supply > 0 else 1.0
    sw_fee_pct = round(float(int(sw_pool.get("base_reward_fee") or 0)) / 100.0, 2)

    # TokenLabs (vIOTA)
    tl_pool = _fields(TOKENLABS_NATIVE_POOL_ID)
    tl_meta = _fields(TOKENLABS_METADATA_ID)
    tl_staked = to_iota(tl_pool.get("total_staked", 0))
    tl_rewards = to_iota(tl_pool.get("total_rewards", 0))
    tl_collected = to_iota(tl_pool.get("collected_rewards", 0))
    tl_pending = to_iota(tl_pool.get("pending", 0))
    tl_underlying = max(0.0, tl_staked + tl_rewards - tl_collected + tl_pending)
    tl_supply = _supply_val(tl_meta)
    tl_rate = (tl_underlying / tl_supply) if tl_supply > 0 else 1.0
    tl_fee_pct = round(float(int(tl_pool.get("base_reward_fee") or 0)) / 100.0, 2)

    # Virtue (VUSD) 4 collateral vaults (incl. cap, interest rate, MCR, open positions)
    virtue_vaults: list[dict[str, Any]] = []
    for asset_sym, vid in VIRTUE_VAULT_SPECS:
        vf = _fields(vid)
        dec = int(vf.get("decimal") or 9)
        amount = float(_unwrap_val(vf.get("balance", 0))) / (10**dec)
        lim = vf.get("limited_supply") or {}
        lim_fields = lim.get("fields") if isinstance(lim, dict) else {}
        vusd_minted = to_usd_6dec((lim_fields or {}).get("supply", 0))
        supply_cap_usd = to_usd_6dec((lim_fields or {}).get("limit", 0))
        ir_pct = round((float(_unwrap_val(vf.get("interest_rate", 0))) / 1e18) * 100.0, 2)
        min_cr_pct = round((float(_unwrap_val(vf.get("min_collateral_ratio", 0))) / 1e9) * 100.0, 2)
        pos_tbl = vf.get("position_table") or {}
        pos_fields = pos_tbl.get("fields") if isinstance(pos_tbl, dict) else {}
        open_positions = int((pos_fields or {}).get("size") or 0)
        virtue_vaults.append(
            {
                "asset": asset_sym,
                "vault_object_id": vid,
                "decimals": dec,
                "amount": round(amount, 8 if dec > 9 else 4),
                "vusd_minted_usd": round(vusd_minted, 2),
                "supply_cap_usd": round(supply_cap_usd, 2),
                "interest_rate_pct": ir_pct,
                "min_cr_pct": min_cr_pct,
                "open_positions": open_positions,
                "is_cap_paused": supply_cap_usd <= 0.0,
            }
        )

    # Virtue Stability Pool v1
    sp_fields = _fields(VIRTUE_STABILITY_POOL_ID)
    sp_vusd_face = round(to_usd_6dec(_unwrap_val(sp_fields.get("vusd_balance", 0))), 2)
    sp_pos_tbl = sp_fields.get("position_table") or {}
    sp_pos_fields = sp_pos_tbl.get("fields") if isinstance(sp_pos_tbl, dict) else {}
    sp_positions = int((sp_pos_fields or {}).get("size") or 0)
    sp_fee_pct = round((float(_unwrap_val(sp_fields.get("fee_rate", 0))) / 1e9) * 100.0, 2)
    sp_rebate_pct = round((float(_unwrap_val(sp_fields.get("rebate_rate", 0))) / 1e9) * 100.0, 2)

    # IOTA Foundation Gate shared state
    gf = _fields(IF_GATE_OBJECT_ID)
    gate_approved_iota = round(to_iota(_unwrap_val(gf.get("approved_amount", 0))), 4)
    gate_reserve_iota = round(to_iota(_unwrap_val(gf.get("reserve", 0))), 4)
    if_gate = {
        "gate_object_id": IF_GATE_OBJECT_ID,
        "approved_count": int(gf.get("approved_count") or 0),
        "rejected_count": int(gf.get("rejected_count") or 0),
        "approved_amount_iota": gate_approved_iota,
        "reserve_iota": gate_reserve_iota,
        "total_funded_iota": round(gate_approved_iota + gate_reserve_iota, 4),
        "treasury": normalize_addr(gf.get("treasury")),
        "iotascan_url": f"https://iotascan.com/mainnet/object/{IF_GATE_OBJECT_ID}",
    }

    return {
        "swirl": {
            "pool_object_id": SWIRL_NATIVE_POOL_ID,
            "metadata_object_id": SWIRL_METADATA_ID,
            "total_staked_iota": round(sw_staked, 4),
            "total_rewards_iota": round(sw_rewards, 4),
            "collected_rewards_iota": round(sw_collected, 4),
            "underlying_iota": round(sw_underlying, 4),
            "st_iota_supply": round(sw_supply, 4),
            "exchange_rate_iota_per_stiota": round(sw_rate, 6),
            "base_reward_fee_pct": sw_fee_pct,
            "paused": bool(sw_pool.get("paused", False)),
            "checked_at_utc": checked_at_utc,
        },
        "tokenlabs": {
            "pool_object_id": TOKENLABS_NATIVE_POOL_ID,
            "metadata_object_id": TOKENLABS_METADATA_ID,
            "total_staked_iota": round(tl_staked, 4),
            "total_rewards_iota": round(tl_rewards, 4),
            "collected_rewards_iota": round(tl_collected, 4),
            "underlying_iota": round(tl_underlying, 4),
            "v_iota_supply": round(tl_supply, 4),
            "exchange_rate_iota_per_viota": round(tl_rate, 6),
            "base_reward_fee_pct": tl_fee_pct,
            "paused": bool(tl_pool.get("paused", False)),
            "checked_at_utc": checked_at_utc,
        },
        "idunn_staking": {
            "checked_at_utc": checked_at_utc,
            "idunn": idunn_pool,
            "baldur": baldur_pool,
        },
        "virtue_vaults": virtue_vaults,
        "virtue_stability_pool": {
            "object_id": VIRTUE_STABILITY_POOL_ID,
            "vusd_balance_face_usd": sp_vusd_face,
            "positions_count": sp_positions,
            "fee_rate_pct": sp_fee_pct,
            "rebate_rate_pct": sp_rebate_pct,
            "iotascan_url": f"https://iotascan.com/mainnet/object/{VIRTUE_STABILITY_POOL_ID}",
        },
        "if_gate": if_gate,
    }


def fetch_iota_daily_price_waterfall() -> dict[str, Any]:
    """Fetch full-history daily IOTA/USD close prices via geo-block-free 5-tier waterfall (0 SU)."""
    mvl = _import_collector("macro_validators_live")
    return mvl.fetch_iota_price_history(start_date_utc="2025-05-05")


def fetch_binance_iota_daily_klines() -> dict[str, float]:
    """Backwards-compatible alias delegating to the geo-block-free 5-tier IOTA daily close waterfall."""
    return fetch_iota_daily_price_waterfall().get("daily_closes") or {}


def fetch_real_markets_rpc_markets(
    extra_market_ids: list[str] | None = None,
) -> dict[str, dict[str, Any]]:
    """Read live PerpMetadataV1 & FeePot<USDT0> for all REAL Markets perpetuals (0 SU)."""
    checked_at_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    all_ids: list[tuple[str, str, str]] = []
    seen: set[str] = set()
    for mid, sym in RM_PRIMARY_KNOWN_MARKETS.items():
        nm = normalize_addr(mid)
        if nm and nm not in seen:
            seen.add(nm)
            all_ids.append((nm, "primary", sym))
    for mid, sym in RM_SECONDARY_KNOWN_MARKETS.items():
        nm = normalize_addr(mid)
        if nm and nm not in seen:
            seen.add(nm)
            all_ids.append((nm, "secondary", sym))
    for mid in extra_market_ids or []:
        nm = normalize_addr(mid)
        if nm and nm not in seen:
            seen.add(nm)
            all_ids.append((nm, "primary", ""))

    def _inspect_one(item: tuple[str, str, str]) -> tuple[str, dict[str, Any]]:
        mid, inst, fallback_sym = item
        meta_out: dict[str, Any] = {
            "market_id": mid,
            "instance": inst,
            "symbol": fallback_sym or f"{mid[:10]}...",
            "underlying": fallback_sym.split("-")[0] if "-" in fallback_sym else None,
            "quote_unit": "USDT",
            "settlement_asset": "USDT",
            "live_feepot_usd": None,
            "pot_balance_usd": None,
            "checked_at_utc": checked_at_utc,
        }
        try:
            df = iota_rpc("iotax_getDynamicFields", [mid, None, 20]) or {}
            df_ids = [x["objectId"] for x in (df.get("data") or []) if x.get("objectId")]
            if not df_ids:
                return mid, meta_out
            objs = iota_rpc("iota_multiGetObjects", [df_ids, {"showContent": True}]) or []
            for o in objs:
                fields = ((o.get("data") or {}).get("content") or {}).get("fields") or {}
                name = fields.get("name")
                val = fields.get("value") or {}
                vfields = val.get("fields") if isinstance(val, dict) else {}
                if name == "product_metadata" and isinstance(vfields, dict):
                    inner = (vfields.get("value") or {}).get("fields") or {}
                    und = str(inner.get("underlying") or "").strip()
                    quo = str(inner.get("quote_unit") or "USDT").strip()
                    sett = str(inner.get("settlement_asset") or quo).strip()
                    if und:
                        meta_out["underlying"] = und
                        meta_out["quote_unit"] = quo
                        meta_out["settlement_asset"] = sett
                        meta_out["symbol"] = f"{und}-{quo}"
                elif name == "collected_fees" and isinstance(vfields, dict):
                    raw_lf = vfields.get("lifetime_fees")
                    if raw_lf is not None:
                        lf_usd = (int(raw_lf) - (1 << 127)) / 1e6
                        meta_out["live_feepot_usd"] = round(lf_usd, 2)
                    pot_f = (vfields.get("pot") or {}).get("fields") or {}
                    if pot_f.get("value") is not None:
                        pv = float(int(pot_f["value"])) / 1e6
                        if pot_f.get("is_neg"):
                            pv = -pv
                        meta_out["pot_balance_usd"] = round(pv, 2)
        except Exception:  # noqa: BLE001
            pass
        return mid, meta_out

    results: dict[str, dict[str, Any]] = {}
    with ThreadPoolExecutor(max_workers=6) as ex:
        for mid, info in ex.map(_inspect_one, all_ids):
            results[mid] = info
    return results


def fetch_iota_names_rpc_audit() -> dict[str, Any]:
    """Walk all live .iota NameRecord objects + Registry & Treasury via free JSON-RPC (0 SU)."""
    rpc_ts_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    now_ms = int(datetime.now(timezone.utc).timestamp() * 1000)

    # 1. Registry sizes + Treasury balance in ONE call
    top_objs = iota_rpc(
        "iota_multiGetObjects",
        [[IOTA_NAMES_REGISTRY_DF_ID, IOTA_NAMES_TREASURY_DF_ID], {"showContent": True}],
    ) or []
    reg_size_rpc = 0
    rev_size_rpc = 0
    treasury_iota = 0.0
    for item in top_objs:
        d = item.get("data") or {}
        oid = normalize_addr(d.get("objectId"))
        f = (d.get("content") or {}).get("fields") or {}
        if oid == normalize_addr(IOTA_NAMES_REGISTRY_DF_ID):
            vf = (f.get("value") or {}).get("fields") or {}
            reg_size_rpc = int(((vf.get("registry") or {}).get("fields") or {}).get("size") or 0)
            rev_size_rpc = int(((vf.get("reverse_registry") or {}).get("fields") or {}).get("size") or 0)
        elif oid == normalize_addr(IOTA_NAMES_TREASURY_DF_ID):
            treasury_iota = round(to_iota(f.get("value", 0)), 4)

    # 2. Paginate all NameRecord object IDs from Registry Table
    field_ids: list[str] = []
    cursor: str | None = None
    for _ in range(250):
        page = iota_rpc("iotax_getDynamicFields", [IOTA_NAMES_TABLE_ID, cursor, 50]) or {}
        for entry in page.get("data") or []:
            oid = entry.get("objectId")
            if oid:
                field_ids.append(oid)
        if not page.get("hasNextPage") or not page.get("nextCursor"):
            break
        cursor = str(page["nextCursor"])

    # 3. Fetch full NameRecord contents in parallel chunks of 50
    chunks = [field_ids[i : i + 50] for i in range(0, len(field_ids), 50)]

    def _fetch_chunk(ids: list[str]) -> list[dict[str, Any]]:
        return iota_rpc("iota_multiGetObjects", [ids, {"showContent": True}]) or []

    total_records = 0
    top_level_count = 0
    subnames_count = 0
    with_target = 0
    with_user_data = 0
    expired_top = 0
    expired_sub = 0
    sentinel_leaf = 0

    len_counts: Counter[str] = Counter()
    len_samples: dict[str, list[str]] = defaultdict(list)
    sub_parent_counts: Counter[str] = Counter()
    exp_q_top: Counter[str] = Counter()
    exp_q_all: Counter[str] = Counter()
    exp_m_top: Counter[str] = Counter()
    exp_m_all: Counter[str] = Counter()

    with ThreadPoolExecutor(max_workers=8) as ex:
        for batch in ex.map(_fetch_chunk, chunks):
            for item in batch:
                f = ((item.get("data") or {}).get("content") or {}).get("fields") or {}
                labels = ((f.get("name") or {}).get("fields") or {}).get("labels") or []
                if not labels:
                    continue
                total_records += 1
                full_domain = ".".join(reversed([str(x) for x in labels]))
                val_f = (f.get("value") or {}).get("fields") or {}
                exp_ms = int(val_f.get("expiration_timestamp_ms") or 0)
                if val_f.get("target_address"):
                    with_target += 1
                udata_contents = ((val_f.get("data") or {}).get("fields") or {}).get("contents") or []
                if udata_contents:
                    with_user_data += 1

                is_top = len(labels) == 2
                if is_top:
                    top_level_count += 1
                    lbl = str(labels[-1])
                    llen = len(lbl)
                    if llen <= 3:
                        tier = "3"
                    elif llen == 4:
                        tier = "4"
                    elif llen == 5:
                        tier = "5"
                    elif llen <= 10:
                        tier = "6_10"
                    else:
                        tier = "11_plus"
                    len_counts[tier] += 1
                    if len(len_samples[tier]) < 8 and llen <= 12:
                        len_samples[tier].append(full_domain)
                else:
                    subnames_count += 1
                    parent_dom = ".".join(reversed([str(x) for x in labels[:2]]))
                    sub_parent_counts[parent_dom] += 1

                if exp_ms <= 0:
                    sentinel_leaf += 1
                else:
                    if exp_ms < now_ms:
                        if is_top:
                            expired_top += 1
                        else:
                            expired_sub += 1
                    dt_exp = datetime.fromtimestamp(exp_ms / 1000.0, tz=timezone.utc)
                    q_label = f"{dt_exp.year}-Q{(dt_exp.month - 1) // 3 + 1}"
                    m_label = dt_exp.strftime("%Y-%m")
                    exp_q_all[q_label] += 1
                    exp_m_all[m_label] += 1
                    if is_top:
                        exp_q_top[q_label] += 1
                        exp_m_top[m_label] += 1

    expiring_total = max(0, total_records - sentinel_leaf)
    exp_quarters = [
        {
            "quarter": qk,
            "top_level": int(exp_q_top.get(qk, 0)),
            "all_records": int(exp_q_all[qk]),
            "share_of_expiring_pct": round((exp_q_all[qk] / expiring_total) * 100.0, 2)
            if expiring_total > 0
            else 0.0,
        }
        for qk in sorted(exp_q_all.keys())
    ]
    exp_monthly_zoom = [
        {
            "month_utc": mk,
            "top_level": int(exp_m_top.get(mk, 0)),
            "all_records": int(exp_m_all[mk]),
        }
        for mk in sorted(exp_m_all.keys())
        if mk >= "2026-09" and mk <= "2028-03"
    ]
    len_specs = (
        ("3", "3 chars", 1500),
        ("4", "4 chars", 250),
        ("5", "5 chars", 50),
        ("6_10", "6-10 chars", 50),
        ("11_plus", "11+ chars", 50),
    )
    length_dist = [
        {
            "tier": tk,
            "label": tlabel,
            "count": int(len_counts.get(tk, 0)),
            "share_pct": round((len_counts.get(tk, 0) / top_level_count) * 100.0, 2)
            if top_level_count > 0
            else 0.0,
            "annual_price_iota": tprice,
            "samples": sorted(len_samples.get(tk, []))[:6],
        }
        for tk, tlabel, tprice in len_specs
    ]
    top_sub_parents = [
        {"parent_domain": pdom, "subnames_count": cnt}
        for pdom, cnt in sub_parent_counts.most_common(12)
    ]

    return {
        "rpc_snapshot_utc": rpc_ts_utc,
        "registry_size_rpc": reg_size_rpc,
        "active_total": total_records or reg_size_rpc,
        "top_level_count": top_level_count,
        "subnames_count": subnames_count,
        "with_target_address": with_target,
        "reverse_lookups": rev_size_rpc,
        "with_user_data": with_user_data,
        "expired_top_level": expired_top,
        "expired_subnames": expired_sub,
        "leaf_sentinel_subnames": sentinel_leaf,
        "treasury_balance_iota": treasury_iota,
        "q1_2027_cliff_count": int(exp_q_all.get("2027-Q1", 0)),
        "q1_2027_cliff_top_level": int(exp_q_top.get("2027-Q1", 0)),
        "q1_2027_cliff_share_pct": round((exp_q_all.get("2027-Q1", 0) / expiring_total) * 100.0, 2)
        if expiring_total > 0
        else 0.0,
        "expiration_histogram": exp_quarters,
        "expiration_monthly_zoom": exp_monthly_zoom,
        "length_distribution": length_dist,
        "top_subname_parents": top_sub_parents,
    }


def fetch_graphql_pools_finance_audit() -> list[dict[str, Any]]:
    """Read all live Pools Finance amm_swap::Pool objects in ONE GraphQL call."""
    query = f"""{{
      objects(first: 50, filter: {{type: "{POOLS_FINANCE_POOL_TYPE}"}}) {{
        pageInfo {{ hasNextPage }}
        nodes {{
          address
          asMoveObject {{
            contents {{
              type {{ repr }}
              json
            }}
          }}
        }}
      }}
    }}"""
    data = iota_graphql(query)
    return ((data.get("objects") or {}).get("nodes") or [])


# ---------------------------------------------------------------------------
# Fetcher 2: IOTA Mainnet GraphQL (Full Genesis Epoch History + 250 TX Sample)
# ---------------------------------------------------------------------------


def _fetch_graphql_epoch_chunk(eids: list[int], fields: str) -> list[dict[str, Any]]:
    blocks = [f"e{eid}: epoch(id: {eid}) {{ {fields} }}" for eid in eids]
    q = "{\n" + "\n".join(blocks) + "\n}"
    data = iota_graphql(q)
    out: list[dict[str, Any]] = []
    for eid in eids:
        row = data.get(f"e{eid}")
        if row and row.get("endTimestamp"):
            out.append(row)
    return out


def fetch_graphql_epochs_and_retention(current_epoch_id: int) -> dict[str, Any]:
    # Fetch ALL completed epochs from Epoch 1 through current_epoch_id - 1
    # GraphQL enforces a 300-node limit per query; 18 epochs * 15 nodes = 270 <= 300.
    fields = (
        "epochId startTimestamp endTimestamp totalTransactions totalCheckpoints "
        "totalGasFees totalStakeRewards fundSize fundInflow fundOutflow netInflow "
        "iotaTotalSupply validatorSet { totalStake }"
    )
    last_completed = max(1, current_epoch_id - 1)
    chunks = [
        list(range(start, min(start + 18, last_completed + 1)))
        for start in range(1, last_completed + 1, 18)
    ]

    raw_rows: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=6) as executor:
        for chunk_rows in executor.map(lambda c: _fetch_graphql_epoch_chunk(c, fields), chunks):
            raw_rows.extend(chunk_rows)
    raw_rows.sort(key=lambda r: int(r["epochId"]))

    meta_q = """{
      genesisEpoch0: epoch(id: 0) { epochId startTimestamp endTimestamp iotaTotalSupply fundSize fundInflow fundOutflow netInflow }
      genesisEpoch1: epoch(id: 1) { epochId startTimestamp endTimestamp iotaTotalSupply }
      txOldest: transactionBlocks(first: 1) { nodes { digest effects { timestamp epoch { epochId } } } }
      txNewest: transactionBlocks(last: 1) { nodes { digest effects { timestamp epoch { epochId } } } }
    }"""
    meta_data = iota_graphql(meta_q)

    epoch_history_all: list[dict[str, Any]] = []
    detailed_all: list[dict[str, Any]] = []
    storage_fund_history: list[dict[str, Any]] = []
    cumulative_burned_iota = 0.0

    ep0 = meta_data.get("genesisEpoch0")
    if ep0 and ep0.get("startTimestamp"):
        ep0_fund_size = to_iota(ep0.get("fundSize"))
        ep0_inflow = to_iota(ep0.get("fundInflow"))
        ep0_outflow = to_iota(ep0.get("fundOutflow"))
        ep0_net = to_iota(ep0.get("netInflow"))
        storage_fund_history.append(
            {
                "d": str(ep0["startTimestamp"])[:10],
                "epoch": 0,
                "inflow_iota": compact_num(ep0_inflow, 2),
                "outflow_iota": compact_num(ep0_outflow, 2),
                "net_delta_iota": compact_num(ep0_net, 2),
                "balance_iota": compact_num(ep0_fund_size + ep0_net, 2),
            }
        )

    for row in raw_rows:
        eid = int(row["epochId"])
        start_ts = row.get("startTimestamp") or ""
        end_ts = row.get("endTimestamp") or ""
        t_start = parse_iso_utc(start_ts)
        t_end = parse_iso_utc(end_ts)
        dur_sec = (t_end - t_start).total_seconds() if (t_start and t_end) else 86400.0
        burn_iota = to_iota(row.get("totalGasFees"))
        rewards_iota = to_iota(row.get("totalStakeRewards"))
        net_issuance_iota = rewards_iota - burn_iota
        burn_ratio_pct = (burn_iota / rewards_iota * 100.0) if rewards_iota > 0 else 0.0
        cumulative_burned_iota += burn_iota
        total_stake_iota = to_iota((row.get("validatorSet") or {}).get("totalStake"))
        storage_fund_iota = to_iota(row.get("fundSize"))
        sf_inflow_iota = to_iota(row.get("fundInflow"))
        sf_outflow_iota = to_iota(row.get("fundOutflow"))
        sf_net_iota = to_iota(row.get("netInflow"))

        storage_fund_history.append(
            {
                "d": start_ts[:10],
                "epoch": eid,
                "inflow_iota": compact_num(sf_inflow_iota, 2),
                "outflow_iota": compact_num(sf_outflow_iota, 2),
                "net_delta_iota": compact_num(sf_net_iota, 2),
                "balance_iota": compact_num(storage_fund_iota + sf_net_iota, 2),
            }
        )

        epoch_history_all.append(
            {
                "epoch": eid,
                "date_utc": start_ts[:10],
                "gas_burned_iota": compact_num(burn_iota, 2),
                "rewards_iota": compact_num(rewards_iota, 1),
                "net_issuance_iota": compact_num(net_issuance_iota, 1),
                "burn_to_issuance_pct": compact_num(burn_ratio_pct, 4),
                "cumulative_burned_iota": compact_num(cumulative_burned_iota, 1),
                "raw_tx_count": int(row.get("totalTransactions") or 0),
                "storage_fund_iota": compact_num(storage_fund_iota, 1),
                "total_stake_iota": compact_num(total_stake_iota, 0),
            }
        )

        detailed_all.append(
            {
                "epoch_id": eid,
                "date_utc": start_ts[:10],
                "start_timestamp_utc": start_ts,
                "end_timestamp_utc": end_ts,
                "duration_hours": round(dur_sec / 3600.0, 4),
                "total_transactions": int(row.get("totalTransactions") or 0),
                "total_checkpoints": int(row.get("totalCheckpoints") or 0),
                "burn_iota": round(burn_iota, 6),
                "rewards_iota": round(rewards_iota, 6),
                "net_issuance_iota": round(net_issuance_iota, 6),
                "burn_to_issuance_pct": round(burn_ratio_pct, 4),
                "start_total_supply_iota": round(to_iota(row.get("iotaTotalSupply")), 4),
                "storage_fund_iota": round(storage_fund_iota, 4),
                "storage_fund_inflow_iota": round(to_iota(row.get("fundInflow")), 4),
                "storage_fund_outflow_iota": round(to_iota(row.get("fundOutflow")), 4),
                "storage_fund_net_inflow_iota": round(to_iota(row.get("netInflow")), 4),
                "total_stake_iota": round(total_stake_iota, 4),
            }
        )

    completed_epochs_7d = [
        {k: v for k, v in ep.items() if k not in ("date_utc", "total_stake_iota")}
        for ep in detailed_all[-7:]
    ]

    oldest_nodes = (meta_data.get("txOldest") or {}).get("nodes") or []
    newest_nodes = (meta_data.get("txNewest") or {}).get("nodes") or []
    oldest_ts = oldest_nodes[0]["effects"]["timestamp"] if oldest_nodes else None
    newest_ts = newest_nodes[0]["effects"]["timestamp"] if newest_nodes else None
    oldest_dt = parse_iso_utc(oldest_ts)
    newest_dt = parse_iso_utc(newest_ts)
    retention_days = (
        round((newest_dt - oldest_dt).total_seconds() / 86400.0, 2)
        if (oldest_dt and newest_dt)
        else None
    )

    return {
        "epoch_history_all": epoch_history_all,
        "recent_epochs": epoch_history_all[-7:],
        "completed_epochs_7d": completed_epochs_7d,
        "storage_fund_history": storage_fund_history,
        "_detailed_epochs_all": detailed_all,
        "graphql_retention": {
            "oldest_tx_timestamp_utc": oldest_ts,
            "oldest_tx_epoch": (
                oldest_nodes[0]["effects"]["epoch"]["epochId"] if oldest_nodes else None
            ),
            "newest_tx_timestamp_utc": newest_ts,
            "newest_tx_epoch": (
                newest_nodes[0]["effects"]["epoch"]["epochId"] if newest_nodes else None
            ),
            "tx_retention_days": retention_days,
            "genesis_epoch_available": bool(meta_data.get("genesisEpoch1")),
            "genesis_epoch_start_utc": (meta_data.get("genesisEpoch1") or {}).get("startTimestamp"),
            "genesis_epoch_0_start_utc": (meta_data.get("genesisEpoch0") or {}).get(
                "startTimestamp"
            ),
            "total_completed_epochs_fetched": len(epoch_history_all),
        },
    }


def _fetch_graphql_validator_batch(eids: list[int]) -> list[dict[str, Any]]:
    blocks = [
        f"""e{eid}: epoch(id: {eid}) {{
          epochId
          startTimestamp
          endTimestamp
          validatorSet {{
            totalStake
            p1: activeValidators(first: 50) {{
              pageInfo {{ hasNextPage endCursor }}
              nodes {{ ...VFields }}
            }}
            p2: activeValidators(last: 50) {{
              nodes {{ ...VFields }}
            }}
          }}
        }}"""
        for eid in eids
    ]
    q = (
        "fragment VFields on Validator {\n"
        "  name\n"
        "  address { address }\n"
        "  stakingPoolIotaBalance\n"
        "  commissionRate\n"
        "}\n{\n"
        + "\n".join(blocks)
        + "\n}"
    )
    data = iota_graphql(q)
    out: list[dict[str, Any]] = []
    for eid in eids:
        row = data.get(f"e{eid}")
        if row and row.get("endTimestamp"):
            out.append(row)
    return out


def fetch_graphql_validator_history(
    current_epoch_id: int,
    live_validators: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Fetch ~111 historical completed epochs of per-validator stake trajectories (0 SU)."""
    latest = max(1, current_epoch_id - 1)
    target_epochs = sorted(
        set(range(1, max(2, latest - 30), 7))
        | {
            max(1, latest - 180),
            max(1, latest - 90),
            max(1, latest - 30),
            max(1, latest - 7),
        }
        | set(range(max(1, latest - 30), latest + 1))
    )
    batches = [target_epochs[i : i + 10] for i in range(0, len(target_epochs), 10)]

    raw_rows: list[dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=5) as executor:
        for batch_rows in executor.map(_fetch_graphql_validator_batch, batches):
            raw_rows.extend(batch_rows)
    raw_rows.sort(key=lambda r: int(r["epochId"]))

    epochs_out: list[dict[str, Any]] = []
    # addr -> {epoch_id: stake_iota}
    val_stakes_by_ep: dict[str, dict[int, float]] = defaultdict(dict)
    val_latest_name: dict[str, str] = {}
    val_latest_comm: dict[str, float] = {}

    for row in raw_rows:
        eid = int(row["epochId"])
        d_utc = str(row.get("startTimestamp") or "")[:10]
        vset = row.get("validatorSet") or {}
        com_iota = to_iota(vset.get("totalStake"))
        p1_nodes = ((vset.get("p1") or {}).get("nodes") or [])
        p2_nodes = ((vset.get("p2") or {}).get("nodes") or [])

        dedup_vals: dict[str, dict[str, Any]] = {}
        for node in p1_nodes + p2_nodes:
            if not node:
                continue
            addr = normalize_addr((node.get("address") or {}).get("address"))
            if addr:
                dedup_vals[addr] = node

        act_iota = 0.0
        for addr, node in dedup_vals.items():
            s_iota = to_iota(node.get("stakingPoolIotaBalance"))
            act_iota += s_iota
            val_stakes_by_ep[addr][eid] = s_iota
            if node.get("name"):
                val_latest_name[addr] = str(node["name"])
            if node.get("commissionRate") is not None:
                val_latest_comm[addr] = float(int(node["commissionRate"])) / 100.0

        epochs_out.append(
            {
                "e": eid,
                "d": d_utc,
                "act_iota": compact_num(act_iota, 2),
                "com_iota": compact_num(com_iota, 2),
            }
        )

    active_live_map: dict[str, dict[str, Any]] = {}
    for lv in live_validators or []:
        addr = normalize_addr(lv.get("address"))
        if addr:
            active_live_map[addr] = lv
            if lv.get("name"):
                val_latest_name[addr] = str(lv["name"])
            if lv.get("commission_rate_pct") is not None:
                val_latest_comm[addr] = float(lv["commission_rate_pct"])

    ep_ids = [ep["e"] for ep in epochs_out]
    ep_latest = ep_ids[-1] if ep_ids else latest

    def _anchor_epoch(lookback: int) -> int:
        target = max(1, ep_latest - lookback)
        if target in ep_ids:
            return target
        cands = [e for e in ep_ids if e <= target]
        return cands[-1] if cands else (ep_ids[0] if ep_ids else 1)

    ep_7 = _anchor_epoch(7)
    ep_30 = _anchor_epoch(30)
    ep_90 = _anchor_epoch(90)
    ep_180 = _anchor_epoch(180)

    def _window_delta(
        smap: dict[int, float], start_ep: int, end_ep: int
    ) -> tuple[float | None, float | None, float, float]:
        s_val = smap.get(start_ep)
        e_val = smap.get(end_ep)
        if s_val is None and e_val is None:
            return None, None, 0.0, 0.0
        s_num = 0.0 if s_val is None else float(s_val)
        e_num = 0.0 if e_val is None else float(e_val)
        delta = e_num - s_num
        pct = ((delta / s_num) * 100.0) if s_num > 0 else None
        return delta, pct, s_num, e_num

    all_addrs = sorted(set(val_stakes_by_ep.keys()) | set(active_live_map.keys()))
    by_validator: dict[str, dict[str, Any]] = {}
    movers_30d: list[dict[str, Any]] = []
    movers_90d: list[dict[str, Any]] = []

    for addr in all_addrs:
        smap = val_stakes_by_ep.get(addr) or {}
        name = val_latest_name.get(addr) or f"{addr[:10]}...{addr[-4:]}"
        comm_pct = val_latest_comm.get(addr, 0.0)
        status = "active" if addr in active_live_map else "inactive"

        d7, _, _, _ = _window_delta(smap, ep_7, ep_latest)
        d30, d30_pct, s30, e30 = _window_delta(smap, ep_30, ep_latest)
        d90, d90_pct, s90, e90 = _window_delta(smap, ep_90, ep_latest)
        d180, _, _, _ = _window_delta(smap, ep_180, ep_latest)

        series = [
            compact_num(smap[eid], 2) if eid in smap else None
            for eid in ep_ids
        ]

        by_validator[addr] = {
            "name": name,
            "commission_pct": compact_num(comm_pct, 2),
            "status": status,
            "delta_7d_iota": compact_num(d7, 2) if d7 is not None else None,
            "delta_30d_iota": compact_num(d30, 2) if d30 is not None else None,
            "delta_90d_iota": compact_num(d90, 2) if d90 is not None else None,
            "delta_180d_iota": compact_num(d180, 2) if d180 is not None else None,
            "delta_30d_pct": round_or_none(d30_pct, 2),
            "delta_90d_pct": round_or_none(d90_pct, 2),
            "series": series,
        }

        if d30 is not None and abs(d30) >= 0.01:
            movers_30d.append(
                {
                    "name": name,
                    "address": addr,
                    "delta_iota": compact_num(d30, 2),
                    "delta_pct": round_or_none(d30_pct, 2),
                    "start_iota": compact_num(s30, 2),
                    "end_iota": compact_num(e30, 2),
                    "status": status,
                }
            )
        if d90 is not None and abs(d90) >= 0.01:
            movers_90d.append(
                {
                    "name": name,
                    "address": addr,
                    "delta_iota": compact_num(d90, 2),
                    "delta_pct": round_or_none(d90_pct, 2),
                    "start_iota": compact_num(s90, 2),
                    "end_iota": compact_num(e90, 2),
                    "status": status,
                }
            )

    top_rising_30d = sorted(
        [m for m in movers_30d if m["delta_iota"] > 0],
        key=lambda m: m["delta_iota"],
        reverse=True,
    )[:6]
    top_falling_30d = sorted(
        [m for m in movers_30d if m["delta_iota"] < 0],
        key=lambda m: m["delta_iota"],
    )[:6]
    top_rising_90d = sorted(
        [m for m in movers_90d if m["delta_iota"] > 0],
        key=lambda m: m["delta_iota"],
        reverse=True,
    )[:6]
    top_falling_90d = sorted(
        [m for m in movers_90d if m["delta_iota"] < 0],
        key=lambda m: m["delta_iota"],
    )[:6]

    commission_history = None
    try:
        mvl = _import_collector("macro_validators_live")
        commission_history = mvl.extract_commission_changes_from_epoch_rows(raw_rows)
    except Exception:  # noqa: BLE001
        commission_history = None

    return {
        "latest_epoch": ep_latest,
        "epoch_anchors": {
            "d7": ep_7,
            "d30": ep_30,
            "d90": ep_90,
            "d180": ep_180,
            "latest": ep_latest,
        },
        "epochs": epochs_out,
        "top_rising_30d": top_rising_30d,
        "top_falling_30d": top_falling_30d,
        "top_rising_90d": top_rising_90d,
        "top_falling_90d": top_falling_90d,
        "by_validator": by_validator,
        "_commission_history": commission_history,
    }


def fetch_graphql_tx_sample(target_count: int, ptb_only: bool) -> list[dict[str, Any]]:
    filter_clause = ", filter: { kind: PROGRAMMABLE_TX }" if ptb_only else ""
    query = f"""query($before: String) {{
      transactionBlocks(last: 50, before: $before{filter_clause}) {{
        pageInfo {{ hasPreviousPage startCursor }}
        nodes {{
          digest
          sender {{ address }}
          gasInput {{ gasSponsor {{ address }} }}
          kind {{
            __typename
            ... on ProgrammableTransactionBlock {{
              transactions(first: 25) {{
                nodes {{
                  __typename
                  ... on MoveCallTransaction {{
                    package
                    module
                    functionName
                  }}
                }}
              }}
            }}
          }}
          effects {{
            status
            timestamp
            gasEffects {{
              gasSummary {{
                computationCost
                storageCost
                storageRebate
              }}
            }}
          }}
        }}
      }}
    }}"""

    collected: list[dict[str, Any]] = []
    cursor: str | None = None
    pages = (target_count + 49) // 50
    for _ in range(pages):
        data = iota_graphql(query, {"before": cursor})
        conn = data["transactionBlocks"]
        nodes = conn.get("nodes") or []
        collected.extend(nodes)
        cursor = conn["pageInfo"].get("startCursor")
        if not conn["pageInfo"].get("hasPreviousPage") or len(collected) >= target_count:
            break
    return collected[:target_count]


def classify_tx(
    tx: dict[str, Any],
    pkg_index: dict[str, dict[str, Any]],
    deployer_index: dict[str, dict[str, Any]],
    shared_rail_rules: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    kind_obj = tx.get("kind") or {}
    kind_name = kind_obj.get("__typename", "Unknown")
    sender = normalize_addr((tx.get("sender") or {}).get("address"))
    sponsor = normalize_addr(((tx.get("gasInput") or {}).get("gasSponsor") or {}).get("address"))
    gas_owner = sponsor if (sponsor and sponsor != "0x" + "0" * 64) else sender
    is_ptb = kind_name == "ProgrammableTransactionBlock"
    is_sponsored = bool(
        is_ptb
        and sender
        and sponsor
        and sponsor != sender
        and sponsor != "0x" + "0" * 64
    )

    gas_summary = ((tx.get("effects") or {}).get("gasEffects") or {}).get("gasSummary") or {}
    gas_burned_iota = to_iota(gas_summary.get("computationCost", 0))

    if not is_ptb:
        return {
            "kind": kind_name,
            "is_ptb": False,
            "is_sponsored": False,
            "sender": sender,
            "signal_tier": "system",
            "matched_entities": [],
            "primary_entity_id": "iota-system",
            "unattributed_packages": [],
            "gas_burned_iota": gas_burned_iota,
            "timestamp": (tx.get("effects") or {}).get("timestamp"),
        }

    called_pkgs: set[str] = set()
    for cmd in (kind_obj.get("transactions") or {}).get("nodes") or []:
        if cmd.get("__typename") == "MoveCallTransaction" and cmd.get("package"):
            called_pkgs.add(normalize_addr(cmd["package"]))

    matched_entities: dict[str, dict[str, Any]] = {}
    unattributed: set[str] = set()

    if sender in deployer_index:
        ent = deployer_index[sender]
        matched_entities[ent["id"]] = ent

    for p in called_pkgs:
        ent = pkg_index.get(p)
        if ent is not None:
            matched_entities[ent["id"]] = ent
        else:
            unattributed.add(p)

    for rule in shared_rail_rules or []:
        if called_pkgs & rule["packages"]:
            if sender in (rule.get("excluded_senders") or set()):
                continue
            if sender in rule["senders"] or gas_owner in rule["sponsors"]:
                ent = rule["entity"]
                matched_entities[ent["id"]] = ent

    # Deterministic 4-tier priority for transaction-level rollup (sums to 100%)
    tiers_present = {e["signal_tier"] for e in matched_entities.values()}
    if "hft_perps" in tiers_present:
        signal_tier = "hft_perps"
    elif "organic_real_world" in tiers_present:
        signal_tier = "organic_real_world"
    else:
        # Native IOTA transfers (no MoveCall) & DeFi/Bridge/Infra/Unmapped apps = Tier 3 Organic
        signal_tier = "organic_defi"

    # Choose single primary entity for non-overlapping attribution summary
    non_system = [e for e in matched_entities.values() if e["signal_tier"] != "system"]
    if non_system:
        priority = {"hft_perps": 0, "organic_real_world": 1, "organic_defi": 2}
        # Prefer exchange over oracle if both appear in the same HFT PTB
        cat_priority = {"hft_perps": 0, "real_world": 1, "shared_rail": 2, "defi": 3, "bridge_stablecoin": 4, "oracle": 5}
        non_system.sort(
            key=lambda e: (priority.get(e["signal_tier"], 9), cat_priority.get(e["category"], 9), e["id"])
        )
        primary_entity_id = non_system[0]["id"]
    elif not called_pkgs:
        primary_entity_id = "native-transfer-or-coin-ops"
    elif matched_entities:
        primary_entity_id = next(iter(matched_entities))
    else:
        primary_entity_id = "unattributed-move-app"

    return {
        "kind": kind_name,
        "is_ptb": True,
        "is_sponsored": is_sponsored,
        "sender": sender,
        "signal_tier": signal_tier,
        "matched_entities": list(matched_entities.values()),
        "primary_entity_id": primary_entity_id,
        "unattributed_packages": sorted(unattributed),
        "gas_burned_iota": gas_burned_iota,
        "timestamp": (tx.get("effects") or {}).get("timestamp"),
    }


def analyze_tx_sample(
    raw_txs: list[dict[str, Any]],
    pkg_index: dict[str, dict[str, Any]],
    deployer_index: dict[str, dict[str, Any]],
    include_entity_breakdown: bool,
    shared_rail_rules: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    n = len(raw_txs)
    tier_counts: Counter[str] = Counter(
        {"system": 0, "hft_perps": 0, "organic_defi": 0, "organic_real_world": 0}
    )
    kind_counts: Counter[str] = Counter()
    entity_touch_counts: Counter[str] = Counter()
    entity_primary_counts: Counter[str] = Counter()
    entity_senders: dict[str, set[str]] = defaultdict(set)
    entity_sponsored: Counter[str] = Counter()
    entity_meta: dict[str, dict[str, Any]] = {}
    unattributed_pkgs: Counter[str] = Counter()

    ptb_count = 0
    sponsored_ptb_count = 0
    organic_ptb_count = 0
    organic_sponsored_count = 0
    gas_burned_total_iota = 0.0
    timestamps: list[datetime] = []

    for raw in raw_txs:
        c = classify_tx(raw, pkg_index, deployer_index, shared_rail_rules=shared_rail_rules)
        tier_counts[c["signal_tier"]] += 1
        kind_counts[c["kind"]] += 1
        gas_burned_total_iota += c["gas_burned_iota"]

        dt = parse_iso_utc(c["timestamp"])
        if dt is not None:
            timestamps.append(dt)

        if c["is_ptb"]:
            ptb_count += 1
            if c["is_sponsored"]:
                sponsored_ptb_count += 1
            if c["signal_tier"] in ("organic_defi", "organic_real_world"):
                organic_ptb_count += 1
                if c["is_sponsored"]:
                    organic_sponsored_count += 1

        if include_entity_breakdown:
            entity_primary_counts[c["primary_entity_id"]] += 1
            for ent in c["matched_entities"]:
                eid = ent["id"]
                entity_touch_counts[eid] += 1
                entity_meta[eid] = ent
                if c["sender"]:
                    entity_senders[eid].add(c["sender"])
                if c["is_sponsored"]:
                    entity_sponsored[eid] += 1
            for up in c["unattributed_packages"]:
                unattributed_pkgs[up] += 1

    span_sec = (
        max((max(timestamps) - min(timestamps)).total_seconds(), 0.001)
        if len(timestamps) >= 2
        else None
    )
    organic_total = tier_counts["organic_defi"] + tier_counts["organic_real_world"]

    out: dict[str, Any] = {
        "sample_size": n,
        "time_span_seconds": round(span_sec, 2) if span_sec is not None else None,
        "implied_raw_tps": round(n / span_sec, 2) if span_sec else None,
        "implied_organic_tps": round(organic_total / span_sec, 2) if span_sec else None,
        "tier_counts": dict(tier_counts),
        "tier_shares_pct": {
            k: round((v / n) * 100.0, 2) if n > 0 else 0.0 for k, v in tier_counts.items()
        },
        "tx_kind_counts": dict(kind_counts),
        "gas_burned_sample_iota": round(gas_burned_total_iota, 6),
        "ptb_count": ptb_count,
        "gas_sponsored_ptb_count": sponsored_ptb_count,
        "gas_sponsored_ptb_pct": round((sponsored_ptb_count / ptb_count) * 100.0, 2)
        if ptb_count > 0
        else 0.0,
        "organic_ptb_count": organic_ptb_count,
        "organic_gas_sponsored_count": organic_sponsored_count,
        "organic_gas_sponsored_pct": round(
            (organic_sponsored_count / organic_ptb_count) * 100.0, 2
        )
        if organic_ptb_count > 0
        else 0.0,
    }

    if include_entity_breakdown:
        by_entity = []
        for eid, touch_cnt in entity_touch_counts.most_common():
            ent = entity_meta[eid]
            by_entity.append(
                {
                    "entity_id": eid,
                    "name": ent["name"],
                    "category": ent["category"],
                    "signal_tier": ent["signal_tier"],
                    "ptb_touch_count": touch_cnt,
                    "ptb_touch_share_pct": round((touch_cnt / n) * 100.0, 2) if n > 0 else 0.0,
                    "primary_entity_tx_count": entity_primary_counts.get(eid, 0),
                    "unique_senders": len(entity_senders[eid]),
                    "sponsored_tx_count": entity_sponsored[eid],
                }
            )
        out["by_entity"] = by_entity
        out["primary_entity_distribution"] = dict(entity_primary_counts.most_common())
        out["unattributed_packages_top10"] = [
            {"package_id": pkg, "ptb_count": cnt}
            for pkg, cnt in unattributed_pkgs.most_common(10)
        ]

    return out


# ---------------------------------------------------------------------------
# Fetcher 3: DefiLlama TVL & Protocols
# ---------------------------------------------------------------------------


def fetch_defillama() -> dict[str, Any]:
    chains = http_json(DEFILLAMA_CHAINS_URL)
    iota_chain = next((c for c in chains if c.get("name") == "IOTA"), None)
    reported_chain_tvl = float(iota_chain.get("tvl", 0.0)) if iota_chain else 0.0

    protocols = http_json(DEFILLAMA_PROTOCOLS_URL)
    defi_protocols = []
    cex_reference = []
    for p in protocols:
        chain_tvls = p.get("chainTvls") or {}
        if "IOTA" not in chain_tvls:
            continue
        tvl_usd = float(chain_tvls.get("IOTA") or 0.0)
        entry = {
            "name": p.get("name"),
            "slug": p.get("slug"),
            "category": p.get("category"),
            "tvl_usd": round(tvl_usd, 2),
        }
        if (p.get("category") or "").upper() == "CEX":
            cex_reference.append(entry)
        else:
            defi_protocols.append(entry)

    defi_protocols.sort(key=lambda x: x["tvl_usd"], reverse=True)
    cex_reference.sort(key=lambda x: x["tvl_usd"], reverse=True)

    hist_raw = http_json(DEFILLAMA_HIST_TVL_URL)
    hist_by_day: dict[str, float] = {}
    if isinstance(hist_raw, list):
        for pt in hist_raw:
            ts = pt.get("date")
            if ts is None:
                continue
            d_utc = datetime.fromtimestamp(int(ts), tz=timezone.utc).strftime("%Y-%m-%d")
            hist_by_day[d_utc] = round(float(pt.get("tvl") or 0.0), 2)
    historical_tvl = [
        {"date_utc": d, "tvl_usd": compact_num(hist_by_day[d], 0)} for d in sorted(hist_by_day)
    ]

    return {
        "reported_chain_tvl_usd": round(reported_chain_tvl, 2),
        "defi_protocols": defi_protocols,
        "defi_incl_lst_tvl_usd": round(sum(p["tvl_usd"] for p in defi_protocols), 2),
        "defillama_cex_tvl_reference": cex_reference,
        "historical_tvl": historical_tvl,
    }


# ---------------------------------------------------------------------------
# Fetcher 4: CEX Market & Derivatives (Binance, OKX, Bybit, Bitfinex)
# ---------------------------------------------------------------------------


def fetch_binance() -> dict[str, Any]:
    spot = http_json("https://api.binance.com/api/v3/ticker/24hr?symbol=IOTAUSDT")
    oi = http_json("https://fapi.binance.com/fapi/v1/openInterest?symbol=IOTAUSDT")
    prem = http_json("https://fapi.binance.com/fapi/v1/premiumIndex?symbol=IOTAUSDT")
    f24 = http_json("https://fapi.binance.com/fapi/v1/ticker/24hr?symbol=IOTAUSDT")

    mark_px = float(prem["markPrice"])
    oi_iota = float(oi["openInterest"])
    funding_8h_pct = float(prem["lastFundingRate"]) * 100.0
    return {
        "spot_listed": True,
        "spot_price_usd": float(spot["lastPrice"]),
        "spot_change_24h_pct": round(float(spot["priceChangePercent"]), 4),
        "spot_volume_24h_usd": round(float(spot["quoteVolume"]), 2),
        "perp_mark_price_usd": mark_px,
        "perp_index_price_usd": float(prem["indexPrice"]),
        "perp_open_interest_iota": round(oi_iota, 2),
        "perp_open_interest_usd": round(oi_iota * mark_px, 2),
        "perp_volume_24h_usd": round(float(f24["quoteVolume"]), 2),
        "funding_rate_8h_pct": round(funding_8h_pct, 6),
        "funding_rate_annualized_pct": round(funding_8h_pct * 3.0 * 365.0, 2),
    }


def fetch_okx() -> dict[str, Any]:
    spot = http_json("https://www.okx.com/api/v5/market/ticker?instId=IOTA-USDT")["data"][0]
    swap = http_json("https://www.okx.com/api/v5/market/ticker?instId=IOTA-USDT-SWAP")["data"][0]
    oi = http_json(
        "https://www.okx.com/api/v5/public/open-interest?instType=SWAP&instId=IOTA-USDT-SWAP"
    )["data"][0]
    funding = http_json("https://www.okx.com/api/v5/public/funding-rate?instId=IOTA-USDT-SWAP")[
        "data"
    ][0]

    spot_last = float(spot["last"])
    spot_open = float(spot["open24h"])
    swap_last = float(swap["last"])
    # On OKX: SPOT volCcy24h is USDT; SWAP volCcy24h is base IOTA
    swap_vol_usd = float(swap["volCcy24h"]) * swap_last
    funding_8h_pct = float(funding["fundingRate"]) * 100.0
    return {
        "spot_listed": True,
        "spot_price_usd": spot_last,
        "spot_change_24h_pct": round(((spot_last - spot_open) / spot_open) * 100.0, 4)
        if spot_open > 0
        else 0.0,
        "spot_volume_24h_usd": round(float(spot["volCcy24h"]), 2),
        "perp_last_price_usd": swap_last,
        "perp_open_interest_iota": round(float(oi["oiCcy"]), 2),
        "perp_open_interest_usd": round(float(oi["oiUsd"]), 2),
        "perp_volume_24h_usd": round(swap_vol_usd, 2),
        "funding_rate_8h_pct": round(funding_8h_pct, 6),
        "funding_rate_annualized_pct": round(funding_8h_pct * 3.0 * 365.0, 2),
    }


def fetch_bybit() -> dict[str, Any]:
    lin = http_json(
        "https://api.bybit.com/v5/market/tickers?category=linear&symbol=IOTAUSDT"
    )["result"]["list"][0]
    funding_8h_pct = float(lin["fundingRate"]) * 100.0
    return {
        "spot_listed": False,
        "spot_price_usd": None,
        "spot_volume_24h_usd": 0.0,
        "perp_last_price_usd": float(lin["lastPrice"]),
        "perp_mark_price_usd": float(lin["markPrice"]),
        "perp_index_price_usd": float(lin["indexPrice"]),
        "perp_open_interest_iota": round(float(lin["openInterest"]), 2),
        "perp_open_interest_usd": round(float(lin["openInterestValue"]), 2),
        "perp_volume_24h_usd": round(float(lin["turnover24h"]), 2),
        "funding_rate_8h_pct": round(funding_8h_pct, 6),
        "funding_rate_annualized_pct": round(funding_8h_pct * 3.0 * 365.0, 2),
    }


def fetch_bitfinex() -> dict[str, Any]:
    spot = http_json("https://api-pub.bitfinex.com/v2/ticker/tIOTUSD")
    deriv = http_json("https://api-pub.bitfinex.com/v2/status/deriv?keys=tIOTF0:USTF0")[0]

    spot_last = float(spot[6])
    spot_vol_iota = float(spot[7])
    mark_px = float(deriv[15]) if deriv[15] is not None else spot_last
    oi_iota = float(deriv[18]) if deriv[18] is not None else 0.0
    funding_8h_pct = float(deriv[12]) * 100.0 if deriv[12] is not None else 0.0
    return {
        "spot_listed": True,
        "spot_price_usd": spot_last,
        "spot_change_24h_pct": round(float(spot[5]) * 100.0, 4),
        "spot_volume_24h_iota": round(spot_vol_iota, 2),
        "spot_volume_24h_usd": round(spot_vol_iota * spot_last, 2),
        "perp_mark_price_usd": mark_px,
        "perp_index_price_usd": float(deriv[4]) if deriv[4] is not None else spot_last,
        "perp_open_interest_iota": round(oi_iota, 2),
        "perp_open_interest_usd": round(oi_iota * mark_px, 2),
        "perp_volume_24h_usd": None,
        "funding_rate_8h_pct": round(funding_8h_pct, 6),
        "funding_rate_annualized_pct": round(funding_8h_pct * 3.0 * 365.0, 2),
    }


# ---------------------------------------------------------------------------
# Fetcher 5: Live Sentio ClickHouse SQL Rollups (Genesis-to-Present, Complete UTC)
# ---------------------------------------------------------------------------


def _sql_hex_list(items: list[str]) -> str:
    """Validate and format hex addresses/package IDs for ClickHouse SQL arrays/IN."""
    cleaned: list[str] = []
    for item in items:
        s = item.strip().lower()
        if not re.fullmatch(r"0x[0-9a-f]+", s):
            raise ValueError(f"Unexpected non-hex address/package ID: {item!r}")
        cleaned.append(f"'{s}'")
    return ", ".join(cleaned)


def _entity_pkgs(entities_by_id: dict[str, dict[str, Any]], *entity_ids: str) -> list[str]:
    pkgs: list[str] = []
    seen: set[str] = set()
    for eid in entity_ids:
        ent = entities_by_id.get(eid) or {}
        for p in ent.get("packages") or []:
            addr = str(p.get("address", "")).strip().lower()
            if addr and addr not in seen:
                seen.add(addr)
                pkgs.append(addr)
    return pkgs


def _shared_rail_predicate_sql(
    ent: dict[str, Any],
    pkg_col: str = "move_calls.package",
    exclude_dedicated_pkgs: list[str] | None = None,
) -> str | None:
    """Build a ClickHouse SQL predicate isolating a verified shared-rail project."""
    sr_pkgs = [
        normalize_addr(p) for p in (ent.get("shared_rail_packages") or []) if p
    ]
    sr_senders = [
        normalize_addr(s) for s in (ent.get("shared_rail_senders") or []) if s
    ]
    sr_sponsors = [
        normalize_addr(s) for s in (ent.get("shared_rail_sponsors") or []) if s
    ]
    sr_excluded = [
        normalize_addr(s) for s in (ent.get("shared_rail_excluded_senders") or []) if s
    ]
    if not sr_pkgs or (not sr_senders and not sr_sponsors):
        return None

    actor_parts: list[str] = []
    if sr_senders:
        actor_parts.append(f"sender IN ({_sql_hex_list(sr_senders)})")
    if sr_sponsors:
        actor_parts.append(f"gas_owner IN ({_sql_hex_list(sr_sponsors)})")
    actor_clause = (
        f"({' OR '.join(actor_parts)})" if len(actor_parts) > 1 else actor_parts[0]
    )
    pkg_clause = f"hasAny({pkg_col}, [{_sql_hex_list(sr_pkgs)}])"
    excl_sender_clause = (
        f" AND sender NOT IN ({_sql_hex_list(sr_excluded)})"
        if sr_excluded
        else ""
    )
    excl_clause = (
        f" AND NOT hasAny({pkg_col}, [{_sql_hex_list(exclude_dedicated_pkgs)}])"
        if exclude_dedicated_pkgs
        else ""
    )
    return f"({actor_clause}{excl_sender_clause} AND {pkg_clause}{excl_clause})"


class _SentioClient:
    """Minimal stdlib Sentio REST/SQL client with retry backoff and secret redaction."""

    def __init__(self, api_key: str, base_url: str = SENTIO_BASE_URL) -> None:
        self._api_key = api_key
        self.base_url = base_url.rstrip("/")

    def _request_json(
        self,
        method: str,
        url: str,
        payload: dict[str, Any] | None = None,
    ) -> tuple[int, Any]:
        headers = {
            "Accept": "application/json",
            "User-Agent": USER_AGENT,
            "api-key": self._api_key,
        }
        data = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            data = json.dumps(payload).encode("utf-8")

        req = urllib.request.Request(url=url, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=SENTIO_HTTP_TIMEOUT_SEC) as resp:
                raw = redact_secret(
                    resp.read().decode("utf-8", errors="replace"), self._api_key
                )
                return resp.status, json.loads(raw)
        except urllib.error.HTTPError as exc:
            raw = redact_secret(
                exc.read().decode("utf-8", errors="replace"), self._api_key
            )
            try:
                body = json.loads(raw)
            except json.JSONDecodeError:
                body = {"raw_text": raw[:500]}
            return exc.code, body
        except Exception as exc:  # noqa: BLE001
            raise RuntimeError(redact_secret(str(exc), self._api_key)) from None

    def discover_project(self) -> tuple[str, str]:
        """Resolve Sentio (owner, slug) from env, /api/v1/projects, or fallback."""
        env_owner = os.environ.get("SENTIO_PROJECT_OWNER", "").strip()
        env_slug = os.environ.get("SENTIO_PROJECT_SLUG", "").strip()
        if "/" in env_slug:
            o, s = env_slug.split("/", 1)
            if o.strip() and s.strip():
                return o.strip(), s.strip()
        if env_owner and env_slug:
            return env_owner, env_slug

        status, body = self._request_json("GET", f"{self.base_url}/projects")
        if status == 200 and isinstance(body, dict):
            for bucket in ("projects", "sharedProjects", "orgProjects"):
                for item in body.get(bucket) or []:
                    if isinstance(item, dict) and item.get("ownerName") and item.get("slug"):
                        return str(item["ownerName"]), str(item["slug"])

        return env_owner or SENTIO_FALLBACK_OWNER, env_slug or SENTIO_FALLBACK_SLUG

    def execute_sql(
        self,
        owner: str,
        slug: str,
        sql: str,
        size: int = 5000,
        max_attempts: int = 4,
    ) -> dict[str, Any]:
        url = (
            f"{self.base_url}/analytics/"
            f"{urllib.parse.quote(owner)}/{urllib.parse.quote(slug)}/sql/execute"
        )
        retry_delays = (3, 6, 10)
        last_err = "Sentio SQL failed."
        for attempt in range(max_attempts):
            try:
                status, body = self._request_json(
                    "POST",
                    url,
                    payload={"sqlQuery": {"sql": sql, "size": size}, "version": 0},
                )
            except RuntimeError as exc:
                last_err = str(exc)
                if attempt < max_attempts - 1:
                    time.sleep(retry_delays[min(attempt, len(retry_delays) - 1)])
                    continue
                raise

            if status in (429, 500, 502, 503, 504) and attempt < max_attempts - 1:
                time.sleep(retry_delays[min(attempt, len(retry_delays) - 1)])
                continue

            if not isinstance(body, dict):
                raise RuntimeError(f"Sentio SQL unexpected HTTP {status} response.")
            if status != 200 or body.get("error"):
                err = redact_secret(str(body.get("error") or body), self._api_key)
                raise RuntimeError(f"Sentio SQL HTTP {status}: {err}")

            rows = (body.get("result") or {}).get("rows") or []
            try:
                su_val = int(body.get("runtimeCost") or 0)
            except (ValueError, TypeError):
                su_val = 0
            compute_stats = body.get("computeStats") or {}
            return {
                "http_status": status,
                "runtime_cost_su": su_val,
                "compute_cost_ms": int(compute_stats.get("computeCostMs") or 0),
                "is_cached": bool(compute_stats.get("isCached")),
                "row_count": len(rows),
                "rows": rows,
            }
        raise RuntimeError(last_err)


def _date_list_inclusive(start_ymd: str, end_ymd: str) -> list[str]:
    d0 = datetime.strptime(start_ymd, "%Y-%m-%d").date()
    d1 = datetime.strptime(end_ymd, "%Y-%m-%d").date()
    out: list[str] = []
    cur = d0
    while cur <= d1:
        out.append(cur.strftime("%Y-%m-%d"))
        cur += timedelta(days=1)
    return out


def _aggregate_activity_window(
    rows_asc: list[dict[str, Any]],
    last_complete_day_utc: str,
    days_window: int | None,
) -> dict[str, Any]:
    if not rows_asc:
        return {"days_covered": 0, "date_range_utc": []}
    if days_window is None:
        subset = rows_asc
    else:
        end_d = datetime.strptime(last_complete_day_utc, "%Y-%m-%d").date()
        start_str = (end_d - timedelta(days=days_window - 1)).strftime("%Y-%m-%d")
        subset = [r for r in rows_asc if start_str <= r["d"] <= last_complete_day_utc]
    if not subset:
        return {"days_covered": 0, "date_range_utc": []}

    tot_tx = sum(r["tot"] for r in subset)
    consensus_tx = sum(r["sys"] for r in subset)
    fee_ptb_tx = sum(r["ptb"] for r in subset)
    hft_tx = sum(r["hft"] for r in subset)
    rwp_tx = sum(r["rwp"] for r in subset)
    fw_tx = sum(r["fw"] for r in subset)
    defi_tx = sum(r["defi"] for r in subset)
    spon_org_tx = sum(r["spon"] for r in subset)
    tot_gas = round(sum(float(r["gas"]) for r in subset), 2)
    hft_gas = round(sum(float(r["hft_g"]) for r in subset), 2)
    rwp_gas = round(sum(float(r["rwp_g"]) for r in subset), 2)
    fw_gas = round(sum(float(r["fw_g"]) for r in subset), 2)
    defi_gas = round(sum(float(r["defi_g"]) for r in subset), 2)

    return {
        "days_covered": len(subset),
        "date_range_utc": [subset[0]["d"], subset[-1]["d"]],
        "total_tx": tot_tx,
        "consensus_noise_tx": consensus_tx,
        "fee_paying_ptb_tx": fee_ptb_tx,
        "hft_fee_paying_tx": hft_tx,
        "real_world_projects_tx": rwp_tx,
        "iota_frameworks_tx": fw_tx,
        "defi_bridge_native_tx": defi_tx,
        "sponsored_organic_tx": spon_org_tx,
        "total_gas_burned_iota": tot_gas,
        "hft_gas_burned_iota": hft_gas,
        "real_world_projects_gas_iota": rwp_gas,
        "iota_frameworks_gas_iota": fw_gas,
        "defi_bridge_native_gas_iota": defi_gas,
    }


def _empty_cex_flow_bucket() -> dict[str, Any]:
    return {
        "inflow_iota": 0.0,
        "sweep_inflow_iota": 0.0,
        "outflow_iota": 0.0,
        "netflow_iota": 0.0,
        "inflow_tx_count": 0,
        "outflow_tx_count": 0,
        "excluded_internal_rebalance_tx_count": 0,
    }


def _accumulate_cex_flow(target: dict[str, Any], row: dict[str, Any]) -> None:
    for fk in ("inflow_iota", "sweep_inflow_iota", "outflow_iota", "netflow_iota"):
        target[fk] = round(target[fk] + float(row.get(fk) or 0.0), 4)
    for ik in ("inflow_tx_count", "outflow_tx_count", "excluded_internal_rebalance_tx_count"):
        target[ik] += int(row.get(ik) or 0)


def _aggregate_cex_window(
    rows: list[dict[str, Any]],
    last_complete_day_utc: str,
    days_window: int,
    named_ids: list[str],
    cluster_ids: list[str],
) -> dict[str, Any]:
    named_id_set = set(named_ids)
    cluster_id_set = set(cluster_ids)
    by_exchange: dict[str, dict[str, Any]] = {
        eid: _empty_cex_flow_bucket() for eid in (named_ids + cluster_ids)
    }
    named_tot = _empty_cex_flow_bucket()
    clusters_tot = _empty_cex_flow_bucket()
    all_tot = _empty_cex_flow_bucket()

    if not rows or not last_complete_day_utc:
        return {
            "window_days_requested": days_window,
            "window_days_covered": 0,
            "date_range_utc": [],
            "named_total": named_tot,
            "clusters_total": clusters_tot,
            "all_tracked_total": all_tot,
            "by_exchange": by_exchange,
            "exchanges": by_exchange,
            "combined_verified_cex": named_tot,
        }
    end_d = datetime.strptime(last_complete_day_utc, "%Y-%m-%d").date()
    start_str = (end_d - timedelta(days=days_window - 1)).strftime("%Y-%m-%d")

    active_days: set[str] = set()
    for r in rows:
        day_str = str(r["day_utc"])
        if not (start_str <= day_str <= last_complete_day_utc):
            continue
        active_days.add(day_str)
        ex = str(r["exchange_id"])
        bucket = by_exchange.setdefault(ex, _empty_cex_flow_bucket())
        _accumulate_cex_flow(bucket, r)
        _accumulate_cex_flow(all_tot, r)
        if ex in named_id_set:
            _accumulate_cex_flow(named_tot, r)
        elif ex in cluster_id_set:
            _accumulate_cex_flow(clusters_tot, r)

    return {
        "window_days_requested": days_window,
        "window_days_covered": len(active_days),
        "date_range_utc": [start_str, last_complete_day_utc],
        "named_total": named_tot,
        "clusters_total": clusters_tot,
        "all_tracked_total": all_tot,
        "by_exchange": by_exchange,
        "exchanges": by_exchange,
        "combined_verified_cex": named_tot,
    }


def _build_known_address_labels(
    cex_doc: dict[str, Any],
    genesis_whales_doc: dict[str, Any] | None = None,
    active_validators: list[dict[str, Any]] | None = None,
) -> dict[str, tuple[str, str]]:
    """Map normalized 64-hex addresses to (human_label, category) with zero guessing."""
    labels: dict[str, tuple[str, str]] = {}
    for exch in cex_doc.get("exchanges", []):
        for w in exch.get("wallets") or []:
            addr = normalize_addr(w.get("address"))
            if addr:
                labels[addr] = (str(w.get("label") or exch.get("name") or ""), "named_cex")
        for excl in exch.get("excluded_addresses") or []:
            addr = normalize_addr(excl.get("address"))
            if addr and addr not in labels:
                labels[addr] = (f"{exch.get('name', 'CEX')} Validator Pool", "validator")
    for cl in cex_doc.get("unattributed_clusters", []):
        for w in cl.get("wallets") or []:
            addr = normalize_addr(w.get("address"))
            if addr and addr not in labels:
                labels[addr] = (str(w.get("label") or cl.get("name") or ""), "unattributed_cluster")
    for gw in (genesis_whales_doc or {}).get("wallets") or []:
        addr = normalize_addr(gw.get("address"))
        if addr and addr not in labels:
            labels[addr] = (str(gw.get("label") or gw.get("id") or ""), "genesis_whale")
    for val in active_validators or []:
        addr = normalize_addr(val.get("address"))
        if addr and addr not in labels:
            vname = str(val.get("name") or "").strip()
            labels[addr] = (f"Validator: {vname}" if vname else "Active Validator", "validator")
    return labels


def _classify_rm_function(module: str, func: str) -> str:
    """Classify REAL Markets + Pyth Lazer Move calls into 5 forensic roles."""
    m = (module or "").strip().lower()
    f = (func or "").strip().lower()
    if m == "account" and f in ("trade", "trade_v2"):
        return "matched_trades"
    if m == "account" and f in ("liquidate", "liquidate_v2"):
        return "liquidations"
    if (
        (
            m == "account"
            and f
            in (
                "deposit_v2",
                "request_withdrawal",
                "process_withdrawal",
                "new",
                "share",
                "set_imr_v2",
                "switch_to_isolated_v2",
                "switch_to_cross_v2",
            )
        )
        or (m == "collateral" and f == "deposit")
        or (m == "withdraw" and f in ("new", "expiration", "best_effort"))
    ):
        return "direct_user_actions"
    if (
        m in ("pyth_lazer", "internal_source", "mark_source", "cross", "ema", "recipe")
        or (
            m == "account"
            and f
            in (
                "set_values_in_orders",
                "settle_funding_v2",
                "prune_withdraw_queues",
                "margin_visitor",
                "visit_position_v2",
                "destroy_visitor",
            )
        )
        or (m == "market_v2" and f in ("update_price_v2", "stage_funding", "realize_market_change", "collect_fees"))
        or (m == "cross_rate" and f in ("update_price", "price"))
        or (m == "v1" and f == "crank")
        or (m == "fixed18" and f == "from_raw_u256")
    ):
        return "automated_crank_oracle"
    return "admin_setup"


def _decode_jb_plant_id(plant_raw: Any) -> tuple[str, str, str]:
    """Decode JB-ANCHOR-V1 16-byte plant array into (hex, uuid, short_prefix)."""
    vals: list[int] | None = None
    if isinstance(plant_raw, list):
        try:
            vals = [int(x) & 0xFF for x in plant_raw]
        except (ValueError, TypeError):
            vals = None
    elif isinstance(plant_raw, str):
        raw_s = plant_raw.strip()
        if raw_s.startswith("["):
            try:
                parsed = json.loads(raw_s)
                if isinstance(parsed, list):
                    vals = [int(x) & 0xFF for x in parsed]
            except (ValueError, TypeError, json.JSONDecodeError):
                vals = None
        elif raw_s.startswith("0x") or re.fullmatch(r"[0-9a-fA-F]+", raw_s):
            hex_clean = raw_s[2:].lower() if raw_s.startswith("0x") else raw_s.lower()
            uuid_str = (
                f"{hex_clean[0:8]}-{hex_clean[8:12]}-{hex_clean[12:16]}-{hex_clean[16:20]}-{hex_clean[20:32]}"
                if len(hex_clean) == 32
                else hex_clean
            )
            return hex_clean, uuid_str, hex_clean[:8]

    if vals:
        hex_clean = bytes(vals).hex()
        uuid_str = (
            f"{hex_clean[0:8]}-{hex_clean[8:12]}-{hex_clean[12:16]}-{hex_clean[16:20]}-{hex_clean[20:32]}"
            if len(hex_clean) == 32
            else hex_clean
        )
        return hex_clean, uuid_str, hex_clean[:8]
    fallback = str(plant_raw or "unknown").strip()
    return fallback, fallback, fallback[:8]


def _build_jumbo_anchor_telemetry(
    daily_rows: list[dict[str, Any]],
    abi_scan_rows: list[dict[str, Any]],
    jb_entity: dict[str, Any],
    verified_pkg_roles: dict[str, str],
    newly_discovered_pkgs: list[str],
    server_today_utc: str,
    last_complete_day_utc: str,
    data_source: str = "sentio_events",
    avg_gas_per_anchor_iota: float | None = None,
) -> dict[str, Any]:
    """Compute Layer 2+3 JB-ANCHOR-V1 per-plant telemetry, anti-spoofing & complete-UTC uptime."""
    abi_sig = jb_entity.get("abi_signature") or {}
    expected_daily_per_plant = int(abi_sig.get("expected_daily_cadence_per_plant") or 48)
    annual_tx_per_plant = int(abi_sig.get("annual_tx_per_plant") or (expected_daily_per_plant * 365))
    default_gas_per_anchor = float(abi_sig.get("expected_net_gas_per_anchor_iota") or 0.001)
    effective_gas_per_anchor = (
        float(avg_gas_per_anchor_iota)
        if (avg_gas_per_anchor_iota is not None and avg_gas_per_anchor_iota > 0)
        else default_gas_per_anchor
    )

    watched_deployers = [
        normalize_addr(d) for d in (jb_entity.get("deployers") or []) if d
    ]
    static_pkg_set = {
        normalize_addr(p.get("address"))
        for p in (jb_entity.get("packages") or [])
        if p.get("address")
    }
    newly_disc_set = {normalize_addr(p) for p in newly_discovered_pkgs if p}

    # Layer 2 ABI audit: separate ABI-matched unknown-deployer packages & excluded false positives
    excluded_non_jb: list[dict[str, Any]] = []
    abi_unverified_pkgs: dict[str, dict[str, Any]] = {}
    for sr in abi_scan_rows or []:
        pkg_id = normalize_addr(sr.get("package_id"))
        if not pkg_id:
            continue
        tot_ev = int(sr.get("total_anchored_events") or 0)
        abi_ev = int(sr.get("abi_matched_events") or 0)
        if abi_ev == 0 and tot_ev > 0:
            excluded_non_jb.append(
                {
                    "package_id": pkg_id,
                    "events_excluded": tot_ev,
                    "reason": "missing_jb_anchor_v1_abi_fields",
                    "first_seen_utc": format_iso_utc(sr.get("first_seen_utc")),
                    "last_seen_utc": format_iso_utc(sr.get("last_seen_utc")),
                }
            )
        elif abi_ev > 0 and pkg_id not in verified_pkg_roles:
            abi_unverified_pkgs[pkg_id] = {
                "package_id": pkg_id,
                "abi_matched_events": abi_ev,
                "first_seen_utc": format_iso_utc(sr.get("first_seen_utc")),
                "last_seen_utc": format_iso_utc(sr.get("last_seen_utc")),
            }

    # Layer 3 grouping by (package_id, sender, plant_id_hex) strictly on complete UTC days
    plant_acc: dict[tuple[str, str, str], dict[str, Any]] = {}
    prod_daily_anchors: dict[str, int] = defaultdict(int)
    prod_daily_records: dict[str, int] = defaultdict(int)
    partial_today_prod_anchors = 0
    partial_today_prod_records = 0
    partial_today_last_utc: str | None = None

    for row in daily_rows or []:
        d_str = str(row.get("day_utc") or "")
        pkg_id = normalize_addr(row.get("package_id"))
        sender = normalize_addr(row.get("sender"))
        if not d_str or not pkg_id:
            continue
        anchors = int(row.get("anchors") or 0)
        records = int(row.get("anchored_records") or 0)
        uniq_seq = int(row.get("uniq_seq_count") or anchors)
        min_seq = int(row.get("min_seq") or 0)
        max_seq = int(row.get("max_seq") or 0)
        first_iso = format_iso_utc(row.get("first_ts_utc"))
        last_iso = format_iso_utc(row.get("last_ts_utc"))

        pkg_role = verified_pkg_roles.get(pkg_id)
        is_verified = pkg_role is not None
        role_norm = pkg_role if is_verified else "abi_unverified"
        ver_tier = "verified_deployer" if is_verified else "abi_matched_unverified"

        if d_str >= server_today_utc:
            if is_verified and role_norm == "prod":
                partial_today_prod_anchors += anchors
                partial_today_prod_records += records
                if last_iso and (not partial_today_last_utc or last_iso > partial_today_last_utc):
                    partial_today_last_utc = last_iso
            continue

        p_hex, p_uuid, p_short = _decode_jb_plant_id(row.get("plant_raw"))
        pkey = (pkg_id, sender, p_hex)
        rec = plant_acc.get(pkey)
        if rec is None:
            rec = {
                "package_id": pkg_id,
                "role": role_norm,
                "verification_tier": ver_tier,
                "sender": sender,
                "plant_id_hex": p_hex,
                "plant_id_uuid": p_uuid,
                "plant_id_short": p_short,
                "anchors": 0,
                "uniq_seq_sum": 0,
                "min_seq": min_seq,
                "max_seq": max_seq,
                "anchored_records": 0,
                "first_utc": first_iso,
                "last_utc": last_iso,
                "daily_anchors": defaultdict(int),
            }
            plant_acc[pkey] = rec

        rec["anchors"] += anchors
        rec["uniq_seq_sum"] += uniq_seq
        if min_seq < rec["min_seq"]:
            rec["min_seq"] = min_seq
        if max_seq > rec["max_seq"]:
            rec["max_seq"] = max_seq
        rec["anchored_records"] += records
        rec["daily_anchors"][d_str] += anchors
        if first_iso and (not rec["first_utc"] or first_iso < rec["first_utc"]):
            rec["first_utc"] = first_iso
        if last_iso and (not rec["last_utc"] or last_iso > rec["last_utc"]):
            rec["last_utc"] = last_iso

        if is_verified and role_norm == "prod":
            prod_daily_anchors[d_str] += anchors
            prod_daily_records[d_str] += records

    last_complete_dt = datetime.strptime(last_complete_day_utc, "%Y-%m-%d").date()
    active_recency_cutoff = (last_complete_dt - timedelta(days=7)).strftime("%Y-%m-%d")

    plants_out: list[dict[str, Any]] = []
    active_verified_plants = 0
    active_abi_unverified_plants = 0
    pre_launch_test_plants = 0
    one_off_test_plants = 0
    prod_anchors_complete = 0
    pre_launch_anchors_complete = 0
    anchored_records_prod = 0
    anchored_records_pre_launch = 0
    sustained_prod_plants: list[dict[str, Any]] = []

    for rec in sorted(
        plant_acc.values(),
        key=lambda x: (
            0 if x["role"] == "prod" else (1 if x["role"] == "abi_unverified" else 2),
            -x["anchors"],
            x["plant_id_short"],
        ),
    ):
        anchors = int(rec["anchors"])
        min_s = int(rec["min_seq"])
        max_s = int(rec["max_seq"])
        uniq_sum = int(rec["uniq_seq_sum"])
        records = int(rec["anchored_records"])
        seq_span = (max_s - min_s + 1) if anchors > 0 else 0
        seq_contiguous = bool(anchors >= 2 and seq_span == uniq_sum and uniq_sum == anchors)
        is_sustained = bool(anchors >= 12 or (uniq_sum >= 3 and seq_contiguous))
        last_day = (rec["last_utc"] or "")[:10]
        is_recent = bool(last_day and last_day >= active_recency_cutoff)

        if rec["role"] == "pre_launch":
            status = "pre_launch_completed" if is_sustained else "pre_launch_one_off_test"
            pre_launch_test_plants += 1
            pre_launch_anchors_complete += anchors
            anchored_records_pre_launch += records
        elif rec["verification_tier"] == "verified_deployer":
            prod_anchors_complete += anchors
            anchored_records_prod += records
            if is_sustained and is_recent:
                status = "active_sustained"
                active_verified_plants += 1
                sustained_prod_plants.append(rec)
            elif is_sustained:
                status = "inactive_sustained"
                sustained_prod_plants.append(rec)
            else:
                status = "one_off_test"
                one_off_test_plants += 1
        else:
            if is_sustained and is_recent:
                status = "active_abi_unverified"
                active_abi_unverified_plants += 1
            elif is_sustained:
                status = "inactive_abi_unverified"
            else:
                status = "one_off_abi_unverified"
                one_off_test_plants += 1

        plants_out.append(
            {
                "package_id": rec["package_id"],
                "role": rec["role"],
                "verification_tier": rec["verification_tier"],
                "sender": rec["sender"],
                "plant_id_hex": rec["plant_id_hex"],
                "plant_id_uuid": rec["plant_id_uuid"],
                "plant_id_short": rec["plant_id_short"],
                "anchors": anchors,
                "min_seq": min_s,
                "max_seq": max_s,
                "seq_contiguous": seq_contiguous,
                "is_sustained": is_sustained,
                "anchored_records": records,
                "avg_records_per_anchor": round(records / anchors, 2) if anchors > 0 else 0.0,
                "first_utc": rec["first_utc"],
                "last_utc": rec["last_utc"],
                "status": status,
            }
        )

    # Complete-UTC-day Heartbeat & Uptime on verified prod packages
    # Each sustained prod plant's full operational days start on its first full 24h UTC day
    # (launch day if first anchor <= 00:30 UTC, else launch_day + 1 day) through last_complete_day_utc.
    plant_full_day_ranges: list[tuple[str, str]] = []
    launch_day_utc: str | None = None
    for sp in sustained_prod_plants:
        f_iso = sp.get("first_utc") or ""
        if len(f_iso) < 10:
            continue
        d0 = f_iso[:10]
        if launch_day_utc is None or d0 < launch_day_utc:
            launch_day_utc = d0
        d0_dt = datetime.strptime(d0, "%Y-%m-%d").date()
        is_full_launch_day = len(f_iso) >= 16 and f_iso[11:16] <= "00:30"
        full_start = d0 if is_full_launch_day else (d0_dt + timedelta(days=1)).strftime("%Y-%m-%d")
        plant_end = last_complete_day_utc if (sp.get("last_utc") or "")[:10] >= active_recency_cutoff else (sp.get("last_utc") or last_complete_day_utc)[:10]
        if full_start <= plant_end:
            plant_full_day_ranges.append((full_start, plant_end))

    daily_prod_series: list[dict[str, Any]] = []
    complete_days_total = 0
    complete_days_meeting_cadence = 0
    downtime_dates_utc: list[str] = []
    first_full_utc_day: str | None = (
        min(rng[0] for rng in plant_full_day_ranges) if plant_full_day_ranges else None
    )
    launch_day_partial_anchors = (
        int(prod_daily_anchors.get(launch_day_utc, 0))
        if (launch_day_utc and (not first_full_utc_day or launch_day_utc < first_full_utc_day))
        else 0
    )

    if launch_day_utc and launch_day_utc <= last_complete_day_utc:
        for d_str in _date_list_inclusive(launch_day_utc, last_complete_day_utc):
            anchors_d = int(prod_daily_anchors.get(d_str, 0))
            records_d = int(prod_daily_records.get(d_str, 0))
            active_full_on_day = sum(
                1 for (s_d, e_d) in plant_full_day_ranges if s_d <= d_str <= e_d
            )
            is_launch_partial = active_full_on_day == 0
            if is_launch_partial:
                expected_d = anchors_d
                met_d = anchors_d > 0
            else:
                expected_d = active_full_on_day * expected_daily_per_plant
                met_d = anchors_d >= expected_d
                complete_days_total += 1
                if met_d:
                    complete_days_meeting_cadence += 1
                else:
                    downtime_dates_utc.append(d_str)
            daily_prod_series.append(
                {
                    "d": d_str,
                    "anchors": anchors_d,
                    "records": records_d,
                    "expected_tx": expected_d,
                    "active_plants": active_full_on_day,
                    "is_launch_partial": is_launch_partial,
                    "met_cadence": met_d,
                }
            )

    downtime_days = complete_days_total - complete_days_meeting_cadence
    uptime_pct = (
        round((complete_days_meeting_cadence / complete_days_total) * 100.0, 2)
        if complete_days_total > 0
        else 0.0
    )
    expected_daily_tx = active_verified_plants * expected_daily_per_plant
    annualized_tx_run_rate = active_verified_plants * annual_tx_per_plant
    annualized_gas_burn_iota = round(annualized_tx_run_rate * effective_gas_per_anchor, 4)

    total_verified_anchors = prod_anchors_complete + pre_launch_anchors_complete
    anchored_records_total = anchored_records_prod + anchored_records_pre_launch
    avg_records_per_anchor = (
        round(anchored_records_total / total_verified_anchors, 4)
        if total_verified_anchors > 0
        else 0.0
    )
    avg_records_per_anchor_prod = (
        round(anchored_records_prod / prod_anchors_complete, 4)
        if prod_anchors_complete > 0
        else 0.0
    )

    verified_packages_summary = []
    for pa, role in sorted(verified_pkg_roles.items(), key=lambda kv: (0 if kv[1] == "prod" else 1, kv[0])):
        src_label = (
            "deployer_watch_new"
            if pa in newly_disc_set and pa not in static_pkg_set
            else "registry_verified"
        )
        verified_packages_summary.append(
            {"package_id": pa, "role": role, "source": src_label}
        )

    return {
        "protocol": str(abi_sig.get("protocol") or "JB-ANCHOR-V1"),
        "data_source": data_source,
        "as_of_complete_utc_day": last_complete_day_utc,
        "partial_today_excluded_utc": server_today_utc,
        "complete_utc_days_only": True,
        "active_verified_plants": active_verified_plants,
        "active_abi_unverified_plants": active_abi_unverified_plants,
        "pre_launch_test_plants": pre_launch_test_plants,
        "one_off_test_plants": one_off_test_plants,
        "prod_anchors_complete": prod_anchors_complete,
        "pre_launch_anchors_complete": pre_launch_anchors_complete,
        "total_verified_anchors_complete": total_verified_anchors,
        "anchored_records_total": anchored_records_total,
        "anchored_records_prod": anchored_records_prod,
        "anchored_records_pre_launch": anchored_records_pre_launch,
        "avg_records_per_anchor": avg_records_per_anchor,
        "avg_records_per_anchor_prod": avg_records_per_anchor_prod,
        "launch_day_utc": launch_day_utc,
        "launch_day_partial_anchors": launch_day_partial_anchors,
        "first_full_utc_day": first_full_utc_day,
        "complete_days_total": complete_days_total,
        "complete_days_meeting_cadence": complete_days_meeting_cadence,
        "uptime_pct": uptime_pct,
        "downtime_days": downtime_days,
        "downtime_dates_utc": downtime_dates_utc,
        "expected_daily_cadence_per_plant": expected_daily_per_plant,
        "expected_daily_tx": expected_daily_tx,
        "annualized_tx_run_rate": annualized_tx_run_rate,
        "avg_gas_per_anchor_iota": round(effective_gas_per_anchor, 6),
        "annualized_gas_burn_iota": annualized_gas_burn_iota,
        "partial_today_prod_anchors": partial_today_prod_anchors,
        "partial_today_prod_records": partial_today_prod_records,
        "partial_today_last_utc": partial_today_last_utc,
        "discovery": {
            "watched_deployers": watched_deployers,
            "verified_packages": verified_packages_summary,
            "newly_discovered_deployer_packages": sorted(newly_disc_set - static_pkg_set),
            "abi_matched_unverified_packages": sorted(
                abi_unverified_pkgs.values(),
                key=lambda x: x["abi_matched_events"],
                reverse=True,
            ),
            "excluded_non_jb_anchored_packages": excluded_non_jb,
            "false_positives_excluded": len(excluded_non_jb),
        },
        "daily_prod_series": daily_prod_series,
        "plants": plants_out,
    }


def fetch_jumbo_block_anchor_telemetry_rpc_fallback(
    jb_entity: dict[str, Any],
    server_today_utc: str,
    last_complete_day_utc: str,
    max_pages_per_pkg: int = 120,
) -> dict[str, Any]:
    """Direct-RPC fallback (`iotax_queryEvents`) for known JB-ANCHOR-V1 packages if Sentio is unavailable."""
    abi_sig = jb_entity.get("abi_signature") or {}
    req_fields = tuple(
        abi_sig.get("required_json_fields")
        or ("plant", "prev", "from_ms", "to_ms", "seq", "count")
    )
    suffix = str(abi_sig.get("event_type_suffix") or "::anchor::Anchored")

    verified_pkg_roles: dict[str, str] = {}
    for p in jb_entity.get("packages") or []:
        pa = normalize_addr(p.get("address"))
        if pa:
            role_raw = str(p.get("role") or "")
            verified_pkg_roles[pa] = "pre_launch" if role_raw.startswith("pre_launch") else "prod"

    grouped: dict[tuple[str, str, str, str], dict[str, Any]] = {}
    abi_scan_rows: list[dict[str, Any]] = []

    for pkg_id in verified_pkg_roles:
        ev_type = f"{pkg_id}{suffix}"
        cursor = None
        total_ev = 0
        abi_ev = 0
        first_iso: str | None = None
        last_iso: str | None = None

        for _ in range(max_pages_per_pkg):
            res = iota_rpc(
                "iotax_queryEvents",
                [{"MoveEventType": ev_type}, cursor, 50, False],
            )
            items = (res or {}).get("data") or []
            for ev in items:
                total_ev += 1
                pjson = ev.get("parsedJson") or {}
                ts_ms = int(ev.get("timestampMs") or 0)
                if ts_ms <= 0:
                    continue
                dt = datetime.fromtimestamp(ts_ms / 1000.0, tz=timezone.utc)
                ts_iso = dt.strftime("%Y-%m-%dT%H:%M:%SZ")
                d_str = ts_iso[:10]
                if not first_iso or ts_iso < first_iso:
                    first_iso = ts_iso
                if not last_iso or ts_iso > last_iso:
                    last_iso = ts_iso

                if not isinstance(pjson, dict) or not all(k in pjson for k in req_fields):
                    continue
                abi_ev += 1
                sender = normalize_addr(ev.get("sender") or pjson.get("sender"))
                plant_raw = json.dumps(pjson.get("plant"), separators=(",", ":"))
                seq_val = int(pjson.get("seq") or 0)
                cnt_val = int(pjson.get("count") or 0)
                gkey = (d_str, pkg_id, sender, plant_raw)
                grec = grouped.get(gkey)
                if grec is None:
                    grec = {
                        "day_utc": d_str,
                        "package_id": pkg_id,
                        "sender": sender,
                        "plant_raw": plant_raw,
                        "anchors": 0,
                        "seqs": set(),
                        "min_seq": seq_val,
                        "max_seq": seq_val,
                        "anchored_records": 0,
                        "first_ts_utc": ts_iso,
                        "last_ts_utc": ts_iso,
                    }
                    grouped[gkey] = grec
                grec["anchors"] += 1
                grec["seqs"].add(seq_val)
                if seq_val < grec["min_seq"]:
                    grec["min_seq"] = seq_val
                if seq_val > grec["max_seq"]:
                    grec["max_seq"] = seq_val
                grec["anchored_records"] += cnt_val
                if ts_iso < grec["first_ts_utc"]:
                    grec["first_ts_utc"] = ts_iso
                if ts_iso > grec["last_ts_utc"]:
                    grec["last_ts_utc"] = ts_iso

            if not (res or {}).get("hasNextPage"):
                break
            cursor = (res or {}).get("nextCursor")
            if cursor is None:
                break

        abi_scan_rows.append(
            {
                "package_id": pkg_id,
                "module": "anchor",
                "total_anchored_events": total_ev,
                "abi_matched_events": abi_ev,
                "first_seen_utc": first_iso,
                "last_seen_utc": last_iso,
            }
        )

    daily_rows: list[dict[str, Any]] = []
    for grec in grouped.values():
        row_clean = dict(grec)
        seqs = row_clean.pop("seqs")
        row_clean["uniq_seq_count"] = len(seqs)
        daily_rows.append(row_clean)
    daily_rows.sort(key=lambda r: (r["day_utc"], r["package_id"]))

    return _build_jumbo_anchor_telemetry(
        daily_rows=daily_rows,
        abi_scan_rows=abi_scan_rows,
        jb_entity=jb_entity,
        verified_pkg_roles=verified_pkg_roles,
        newly_discovered_pkgs=[],
        server_today_utc=server_today_utc,
        last_complete_day_utc=last_complete_day_utc,
        data_source="direct_rpc_fallback",
    )


def fetch_sentio_optional(
    source_status: dict[str, Any],
    entities_doc: dict[str, Any],
    cex_doc: dict[str, Any],
    genesis_whales_doc: dict[str, Any] | None = None,
    active_validators: list[dict[str, Any]] | None = None,
    pkg_index: dict[str, dict[str, Any]] | None = None,
    spot_price_usd: float | None = None,
    iota_daily_closes: dict[str, float] | None = None,
) -> dict[str, Any]:
    api_key = os.environ.get("SENTIO_API_KEY", "").strip()
    if not api_key:
        source_status["sentio_sql"] = {
            "status": "skipped",
            "reason": "SENTIO_API_KEY not set (optional Sentio ClickHouse rollup).",
        }
        return {
            "status": "skipped",
            "sql_file": "pipeline/sentio_queries.sql",
            "note": "Set SENTIO_API_KEY (in env or local .env) to execute live Genesis-to-present ClickHouse rollups on Sentio's free 200M SU/mo tier.",
        }

    def _run() -> dict[str, Any]:
        client = _SentioClient(
            api_key=api_key,
            base_url=os.environ.get("SENTIO_BASE_URL", SENTIO_BASE_URL),
        )
        owner, slug = client.discover_project()
        all_entities = entities_doc.get("entities", [])
        entities_by_id = {e["id"]: e for e in all_entities}

        query_stats: dict[str, Any] = {}
        total_su = 0

        def _exec(qname: str, sql: str, size: int = 5000) -> list[dict[str, Any]]:
            nonlocal total_su
            try:
                res = client.execute_sql(owner, slug, sql, size=size)
            except Exception as exc:  # noqa: BLE001
                raise RuntimeError(f"[{qname}] {exc}") from None
            total_su += int(res.get("runtime_cost_su") or 0)
            query_stats[qname] = {
                "http_status": res["http_status"],
                "runtime_cost_su": res["runtime_cost_su"],
                "compute_cost_ms": res["compute_cost_ms"],
                "is_cached": res["is_cached"],
                "row_count": res["row_count"],
            }
            return res["rows"]

        # ------------------------------------------------------------------
        # Step 0 (Layer 1): Generalized Deployer Watch Package Discovery
        # Watches all entities with tracking_mode == 'by_deployer' (Salus v1+v2)
        # OR watch_deployers == True (Jumbo Block) for automatic package discovery.
        # ------------------------------------------------------------------
        deployer_watched_entities = [
            e
            for e in all_entities
            if e.get("entity_group") != "system"
            and e.get("status") in LIVE_ENTITY_STATUSES
            and (e.get("tracking_mode") == "by_deployer" or bool(e.get("watch_deployers")))
        ]
        watched_deployer_to_eid: dict[str, str] = {}
        for we in deployer_watched_entities:
            we_id = str(we["id"])
            for dep in we.get("deployers") or []:
                dep_norm = normalize_addr(dep)
                if dep_norm:
                    watched_deployer_to_eid[dep_norm] = we_id

        watched_deployers_list = sorted(watched_deployer_to_eid.keys())
        deployer_pub_tx_rows: list[dict[str, Any]] = []
        deployer_pub_pkg_rows: list[dict[str, Any]] = []
        if watched_deployers_list:
            dep_hex_sql = _sql_hex_list(watched_deployers_list)
            dep_tx_sql = f"""
SELECT
    digest,
    sender AS deployer_address,
    toString(toDate(timestamp)) AS publish_day_utc,
    toString(timestamp) AS publish_timestamp_utc
FROM iota.transactions
WHERE sender IN ({dep_hex_sql})
  AND publish_count > 0
ORDER BY timestamp DESC
LIMIT 1000
"""
            deployer_pub_tx_rows = _exec("deployer_publish_txs", dep_tx_sql, size=1000)

            dep_pkg_sql = f"""
SELECT
    toString(toDate(oc.timestamp)) AS publish_day_utc,
    toString(oc.timestamp) AS publish_timestamp_utc,
    oc.digest AS digest,
    oc.object_id AS published_package_id,
    oc.modules AS modules
FROM iota.object_changes AS oc
WHERE oc.type = 'published'
  AND oc.digest IN (
      SELECT digest
      FROM iota.transactions
      WHERE sender IN ({dep_hex_sql})
        AND publish_count > 0
  )
ORDER BY oc.timestamp DESC
LIMIT 1000
"""
            deployer_pub_pkg_rows = _exec("deployer_published_packages", dep_pkg_sql, size=1000)

        digest_to_deployer = {
            str(r.get("digest") or ""): normalize_addr(r.get("deployer_address"))
            for r in deployer_pub_tx_rows
            if r.get("digest") and r.get("deployer_address")
        }
        discovered_rows_by_eid: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for pr in deployer_pub_pkg_rows:
            dig = str(pr.get("digest") or "")
            dep_addr = digest_to_deployer.get(dig, "")
            we_id = watched_deployer_to_eid.get(dep_addr)
            pkg_id = normalize_addr(pr.get("published_package_id"))
            if not we_id or not pkg_id:
                continue
            discovered_rows_by_eid[we_id].append(
                {
                    "publish_day_utc": str(pr.get("publish_day_utc") or ""),
                    "publish_timestamp_utc": str(pr.get("publish_timestamp_utc") or ""),
                    "digest": dig,
                    "deployer": dep_addr,
                    "published_package_id": pkg_id,
                    "modules": [str(m) for m in (pr.get("modules") or []) if m],
                }
            )

        dynamic_pkgs_by_eid: dict[str, list[str]] = {}
        newly_discovered_by_eid: dict[str, list[str]] = {}
        for we in deployer_watched_entities:
            we_id = str(we["id"])
            static_pkgs = _entity_pkgs(entities_by_id, we_id)
            static_set = set(static_pkgs)
            disc_pkgs = [
                r["published_package_id"]
                for r in discovered_rows_by_eid.get(we_id, [])
                if r.get("published_package_id")
            ]
            merged = list(dict.fromkeys(static_pkgs + disc_pkgs))
            dynamic_pkgs_by_eid[we_id] = merged
            newly_discovered_by_eid[we_id] = [p for p in dict.fromkeys(disc_pkgs) if p not in static_set]

        def _ent_all_pkgs(eid: str) -> list[str]:
            return dynamic_pkgs_by_eid.get(eid) or _entity_pkgs(entities_by_id, eid)

        salus_deployers = [
            normalize_addr(d)
            for d in ((entities_by_id.get("salus-platform") or {}).get("deployers") or [])
            if d
        ]
        salus_deployer = salus_deployers[0] if salus_deployers else ""
        salus_rows = discovered_rows_by_eid.get("salus-platform", [])
        salus_all_pkgs = _ent_all_pkgs("salus-platform")
        jumbo_all_pkgs = _ent_all_pkgs("jumbo-block")

        # Build canonical non-system on-chain entity lists (ZERO "Other Real World")
        dedicated_onchain_entities = [
            e
            for e in all_entities
            if e.get("entity_group") != "system"
            and e.get("status") in LIVE_ENTITY_STATUSES
            and ((e.get("packages") or []) or e.get("tracking_mode") == "by_deployer")
        ]
        shared_rail_entities = [
            e
            for e in all_entities
            if e.get("entity_group") != "system"
            and e.get("status") in LIVE_ENTITY_STATUSES
            and (e.get("shared_rail_packages") or [])
            and ((e.get("shared_rail_senders") or []) or (e.get("shared_rail_sponsors") or []))
        ]
        dedicated_id_set = {str(e["id"]) for e in dedicated_onchain_entities}
        shared_rail_id_set = {str(e["id"]) for e in shared_rail_entities}
        onchain_entities = [
            e
            for e in all_entities
            if str(e.get("id")) in (dedicated_id_set | shared_rail_id_set)
        ]
        hft_entities = [
            e for e in dedicated_onchain_entities if e.get("entity_group") == "hft_fee_paying"
        ]
        non_hft_entities = [
            e for e in dedicated_onchain_entities if e.get("entity_group") != "hft_fee_paying"
        ]

        # Package lists for mutually-exclusive 5-bucket rollup & HFT entities
        hft_pkgs = _entity_pkgs(entities_by_id, *[e["id"] for e in hft_entities])
        rm1_pkgs = _entity_pkgs(entities_by_id, "real-markets-primary")
        rm2_pkgs = _entity_pkgs(entities_by_id, "real-markets-secondary")
        pyth_lazer_pkgs = _entity_pkgs(entities_by_id, "pyth-lazer")
        pyth_core_pkgs = _entity_pkgs(entities_by_id, "pyth-core")

        rw_proj_pkgs = list(
            dict.fromkeys(
                p
                for e in non_hft_entities
                if e.get("entity_group") == "real_world_project"
                for p in _ent_all_pkgs(str(e["id"]))
            )
        )
        fw_pkgs = _entity_pkgs(
            entities_by_id,
            *[e["id"] for e in non_hft_entities if e.get("entity_group") == "iota_framework"],
        )
        defi_tracked_pkgs = _entity_pkgs(
            entities_by_id,
            *[e["id"] for e in non_hft_entities if e.get("entity_group") == "defi_bridge_infra"],
        )
        core_system_pkgs = [
            "0x1",
            "0x2",
            "0x3",
            "0x107a",
            "0x0000000000000000000000000000000000000000000000000000000000000001",
            "0x0000000000000000000000000000000000000000000000000000000000000002",
            "0x0000000000000000000000000000000000000000000000000000000000000003",
            "0x000000000000000000000000000000000000000000000000000000000000107a",
        ]

        # Shared-rail project predicates for Query 1B (attributed to real_world_projects -> ZERO double-counting!)
        shared_rail_rwp_preds: list[str] = []
        for sr_ent in shared_rail_entities:
            if sr_ent.get("entity_group") != "real_world_project":
                continue
            pred = _shared_rail_predicate_sql(sr_ent, pkg_col="move_calls.package")
            if pred:
                shared_rail_rwp_preds.append(pred)
        rwp_bucket_expr = " OR ".join(
            [
                f"sender IN ({_sql_hex_list(salus_deployers)})",
                f"hasAny(move_calls.package, [{_sql_hex_list(rw_proj_pkgs)}])",
            ]
            + shared_rail_rwp_preds
        )

        # ------------------------------------------------------------------
        # Query 1A: Full-Genesis Daily Consensus Noise & Network Totals
        # ------------------------------------------------------------------
        q1a_sql = f"""
SELECT
    toString(toDate(now())) AS server_today_utc,
    toString(toDate(timestamp)) AS day_utc,
    count() AS total_tx,
    countIf(is_system_tx = 1) AS consensus_noise_tx,
    countIf(is_system_tx = 1 AND startsWith(kind, 'ConsensusCommitPrologue')) AS system_consensus_prologue_tx,
    countIf(is_system_tx = 1 AND kind = 'RandomnessStateUpdate') AS system_randomness_update_tx,
    countIf(is_system_tx = 1 AND NOT startsWith(kind, 'ConsensusCommitPrologue') AND kind != 'RandomnessStateUpdate') AS system_other_tx,
    countIf(is_system_tx = 0) AS fee_paying_ptb_tx,
    countIf(is_system_tx = 0 AND status = 'success') AS fee_paying_ptb_success_tx,
    countIf(is_system_tx = 0 AND is_sponsored_tx = 1) AS fee_paying_ptb_sponsored_tx,
    round(sum(gas_used_computation_cost / 1e9), 4) AS total_gas_burned_iota,
    round(sum((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 4) AS net_gas_iota,
    round(sum((toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 4) AS storage_net_delta_iota
FROM iota.transactions
WHERE timestamp >= toDateTime('{GENESIS_DATE_UTC} 00:00:00')
GROUP BY day_utc
ORDER BY day_utc ASC
"""
        sys_rows = _exec("daily_system_totals_genesis", q1a_sql, size=2000)
        server_today_utc = (
            str(sys_rows[-1].get("server_today_utc") or "")
            if sys_rows
            else datetime.now(timezone.utc).strftime("%Y-%m-%d")
        )
        today_date = datetime.strptime(server_today_utc, "%Y-%m-%d").date()
        last_complete_day_utc = (today_date - timedelta(days=1)).strftime("%Y-%m-%d")
        cutoff_7d_start = (today_date - timedelta(days=7)).strftime("%Y-%m-%d")
        cutoff_14d_start = (today_date - timedelta(days=14)).strftime("%Y-%m-%d")
        cutoff_30d_start = (today_date - timedelta(days=30)).strftime("%Y-%m-%d")
        cutoff_90d_start = (today_date - timedelta(days=90)).strftime("%Y-%m-%d")
        cutoff_180d_start = (today_date - timedelta(days=180)).strftime("%Y-%m-%d")
        cutoff_360d_start = (today_date - timedelta(days=360)).strftime("%Y-%m-%d")

        # ------------------------------------------------------------------
        # Query 1B: Full-Genesis Daily 5-Bucket & 4-HFT Entity Rollup
        # (2 fast chunks over `is_system_tx = 0` -> ~10-17s each, zero 504s)
        # ------------------------------------------------------------------
        bucket_chunk_specs = [
            (
                "daily_ptb_buckets_genesis_to_180d",
                f"timestamp >= toDateTime('{GENESIS_DATE_UTC} 00:00:00') AND toDate(timestamp) < toDate('{cutoff_180d_start}')",
            ),
            (
                "daily_ptb_buckets_180d_to_now",
                f"toDate(timestamp) >= toDate('{cutoff_180d_start}')",
            ),
        ]

        ptb_by_day: dict[str, dict[str, Any]] = {}
        dedicated_daily_tx: dict[str, dict[str, int]] = defaultdict(dict)
        dedicated_daily_gas: dict[str, dict[str, float]] = defaultdict(dict)
        shared_rail_daily_tx: dict[str, dict[str, int]] = defaultdict(dict)
        shared_rail_daily_gas: dict[str, dict[str, float]] = defaultdict(dict)
        entity_daily_tx: dict[str, dict[str, int]] = defaultdict(dict)
        entity_daily_gas: dict[str, dict[str, float]] = defaultdict(dict)
        last_active_by_eid: dict[str, str] = {}

        def _update_last_active(eid: str, raw_ts: Any) -> None:
            iso = format_iso_utc(raw_ts)
            if not iso:
                return
            prev = last_active_by_eid.get(eid)
            if not prev or iso > prev:
                last_active_by_eid[eid] = iso

        for cname, where_dt in bucket_chunk_specs:
            q_chunk = f"""
WITH ptbs AS (
    SELECT
        toDate(timestamp) AS day_utc,
        timestamp AS ts,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS tx_gas_iota,
        hasAny(move_calls.package, [{_sql_hex_list(rm1_pkgs)}]) AS is_rm1,
        hasAny(move_calls.package, [{_sql_hex_list(rm2_pkgs)}]) AS is_rm2,
        hasAny(move_calls.package, [{_sql_hex_list(pyth_lazer_pkgs)}]) AS is_pl,
        hasAny(move_calls.package, [{_sql_hex_list(pyth_core_pkgs)}]) AS is_pc,
        multiIf(
            hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}]), 'hft_fee_paying',
            {rwp_bucket_expr}, 'real_world_projects',
            hasAny(move_calls.package, [{_sql_hex_list(fw_pkgs)}]), 'iota_frameworks',
            'defi_bridge_native'
        ) AS bucket,
        hasAny(move_calls.package, [{_sql_hex_list(defi_tracked_pkgs)}]) AS is_defi_tracked,
        empty(arrayFilter(p -> p NOT IN ({_sql_hex_list(core_system_pkgs)}), move_calls.package)) AS is_native_core_only
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND {where_dt}
)
SELECT
    toString(day_utc) AS day_utc,
    countIf(bucket = 'hft_fee_paying') AS hft_fee_paying_tx,
    round(sumIf(tx_gas_iota, bucket = 'hft_fee_paying'), 4) AS hft_gas_burned_iota,
    countIf(bucket = 'real_world_projects') AS real_world_projects_tx,
    round(sumIf(tx_gas_iota, bucket = 'real_world_projects'), 4) AS real_world_projects_gas_iota,
    countIf(bucket = 'iota_frameworks') AS iota_frameworks_tx,
    round(sumIf(tx_gas_iota, bucket = 'iota_frameworks'), 4) AS iota_frameworks_gas_iota,
    countIf(bucket = 'defi_bridge_native') AS defi_bridge_native_tx,
    round(sumIf(tx_gas_iota, bucket = 'defi_bridge_native'), 4) AS defi_bridge_native_gas_iota,
    countIf(bucket = 'defi_bridge_native' AND is_defi_tracked) AS cov_defi_tracked_tx,
    round(sumIf(tx_gas_iota, bucket = 'defi_bridge_native' AND is_defi_tracked), 4) AS cov_defi_tracked_gas,
    countIf(bucket = 'defi_bridge_native' AND NOT is_defi_tracked AND is_native_core_only) AS cov_native_core_tx,
    round(sumIf(tx_gas_iota, bucket = 'defi_bridge_native' AND NOT is_defi_tracked AND is_native_core_only), 4) AS cov_native_core_gas,
    countIf(bucket = 'defi_bridge_native' AND NOT is_defi_tracked AND NOT is_native_core_only) AS cov_unattr_apps_tx,
    round(sumIf(tx_gas_iota, bucket = 'defi_bridge_native' AND NOT is_defi_tracked AND NOT is_native_core_only), 4) AS cov_unattr_apps_gas,
    countIf(is_sponsored_tx = 1) AS sponsored_all_ptb_tx,
    countIf(is_sponsored_tx = 1 AND bucket != 'hft_fee_paying') AS sponsored_organic_tx,
    countIf(is_rm1) AS rm1_tx,
    round(sumIf(tx_gas_iota, is_rm1), 4) AS rm1_gas,
    toString(maxIf(ts, is_rm1)) AS rm1_last_ts,
    countIf(is_rm2) AS rm2_tx,
    round(sumIf(tx_gas_iota, is_rm2), 4) AS rm2_gas,
    toString(maxIf(ts, is_rm2)) AS rm2_last_ts,
    countIf(is_pl) AS pl_tx,
    round(sumIf(tx_gas_iota, is_pl), 4) AS pl_gas,
    toString(maxIf(ts, is_pl)) AS pl_last_ts,
    countIf(is_pc) AS pc_tx,
    round(sumIf(tx_gas_iota, is_pc), 4) AS pc_gas,
    toString(maxIf(ts, is_pc)) AS pc_last_ts
FROM ptbs
GROUP BY day_utc
ORDER BY day_utc ASC
"""
            for r in _exec(cname, q_chunk, size=1000):
                d_str = str(r["day_utc"])
                ptb_by_day[d_str] = r
                for eid, prefix in (
                    ("real-markets-primary", "rm1"),
                    ("real-markets-secondary", "rm2"),
                    ("pyth-lazer", "pl"),
                    ("pyth-core", "pc"),
                ):
                    tx_c = int(r.get(f"{prefix}_tx") or 0)
                    if tx_c > 0:
                        _update_last_active(eid, r.get(f"{prefix}_last_ts"))
                        if d_str < server_today_utc:
                            dedicated_daily_tx[eid][d_str] = tx_c
                            dedicated_daily_gas[eid][d_str] = float(r.get(f"{prefix}_gas") or 0.0)

        # Merge Query 1A + Query 1B strictly separating complete UTC days vs partial today
        daily_activity_all: list[dict[str, Any]] = []
        legacy_daily_complete: list[dict[str, Any]] = []
        storage_daily_deltas_complete: list[dict[str, Any]] = []
        sys_complete_by_day: dict[str, dict[str, int]] = {}
        partial_today_storage_delta_iota = 0.0
        partial_today_activity: dict[str, Any] | None = None

        for srow in sys_rows:
            d_str = str(srow["day_utc"])
            prow = ptb_by_day.get(d_str) or {}
            total_tx = int(srow.get("total_tx") or 0)
            consensus_tx = int(srow.get("consensus_noise_tx") or 0)
            fee_ptb_tx = int(srow.get("fee_paying_ptb_tx") or 0)
            fee_ptb_succ_tx = int(srow.get("fee_paying_ptb_success_tx") or 0)
            fee_ptb_spon_tx = int(srow.get("fee_paying_ptb_sponsored_tx") or 0)
            hft_tx = int(prow.get("hft_fee_paying_tx") or 0)
            rwp_tx = int(prow.get("real_world_projects_tx") or 0)
            fw_tx = int(prow.get("iota_frameworks_tx") or 0)
            defi_tx = int(prow.get("defi_bridge_native_tx") or 0)
            spon_all = int(prow.get("sponsored_all_ptb_tx") or 0)
            spon_org = int(prow.get("sponsored_organic_tx") or 0)
            tot_gas = round(float(srow.get("total_gas_burned_iota") or 0.0), 4)
            net_gas = round(float(srow.get("net_gas_iota") or 0.0), 4)
            storage_net_delta = round(float(srow.get("storage_net_delta_iota") or 0.0), 4)
            hft_gas = round(float(prow.get("hft_gas_burned_iota") or 0.0), 4)
            rwp_gas = round(float(prow.get("real_world_projects_gas_iota") or 0.0), 4)
            fw_gas = round(float(prow.get("iota_frameworks_gas_iota") or 0.0), 4)
            defi_gas = round(float(prow.get("defi_bridge_native_gas_iota") or 0.0), 4)

            compact_row = {
                "d": d_str,
                "tot": total_tx,
                "sys": consensus_tx,
                "ptb": fee_ptb_tx,
                "hft": hft_tx,
                "hft_g": compact_num(hft_gas, 2),
                "rwp": rwp_tx,
                "rwp_g": compact_num(rwp_gas, 2),
                "fw": fw_tx,
                "fw_g": compact_num(fw_gas, 2),
                "defi": defi_tx,
                "defi_g": compact_num(defi_gas, 2),
                "spon": spon_org,
                "gas": compact_num(tot_gas, 2),
            }

            if d_str >= server_today_utc:
                partial_today_storage_delta_iota += storage_net_delta
                partial_today_activity = {
                    "date_utc": d_str,
                    "is_complete_utc_day": False,
                    "note": "In-progress UTC day excluded from all complete daily charts and sparklines to prevent a fake drop-off cliff.",
                    "total_tx": total_tx,
                    "consensus_noise_tx": consensus_tx,
                    "fee_paying_ptb_tx": fee_ptb_tx,
                    "hft_fee_paying_tx": hft_tx,
                    "hft_gas_burned_iota": compact_num(hft_gas, 2),
                    "real_world_projects_tx": rwp_tx,
                    "real_world_projects_gas_iota": compact_num(rwp_gas, 2),
                    "iota_frameworks_tx": fw_tx,
                    "iota_frameworks_gas_iota": compact_num(fw_gas, 2),
                    "defi_bridge_native_tx": defi_tx,
                    "defi_bridge_native_gas_iota": compact_num(defi_gas, 2),
                    "sponsored_organic_tx": spon_org,
                    "total_gas_burned_iota": compact_num(tot_gas, 2),
                }
                continue

            daily_activity_all.append(compact_row)
            sys_complete_by_day[d_str] = {
                "total_tx": total_tx,
                "ptb_tx": fee_ptb_tx,
                "ptb_success_tx": fee_ptb_succ_tx,
                "ptb_sponsored_tx": fee_ptb_spon_tx,
                "non_hft_ptb_tx": max(0, fee_ptb_tx - hft_tx),
                "sponsored_organic_tx": spon_org,
            }
            storage_daily_deltas_complete.append(
                {"d": d_str, "net_delta_iota": storage_net_delta}
            )
            legacy_daily_complete.append(
                {
                    "day_utc": d_str,
                    "total_tx": total_tx,
                    "tier1_system_tx": consensus_tx,
                    "system_consensus_prologue_tx": int(
                        srow.get("system_consensus_prologue_tx") or 0
                    ),
                    "system_randomness_update_tx": int(
                        srow.get("system_randomness_update_tx") or 0
                    ),
                    "system_other_tx": int(srow.get("system_other_tx") or 0),
                    "fee_paying_ptb_tx": fee_ptb_tx,
                    "tier2_hft_perps_tx": hft_tx,
                    "tier3_organic_defi_tx": defi_tx,
                    "tier4_real_world_tx": rwp_tx + fw_tx,
                    "real_world_projects_tx": rwp_tx,
                    "iota_frameworks_tx": fw_tx,
                    "gas_sponsored_all_ptb_tx": spon_all,
                    "gas_sponsored_organic_tx": spon_org,
                    "gas_burned_iota": compact_num(tot_gas, 2),
                    "tier2_gas_burned_iota": compact_num(hft_gas, 2),
                    "tier3_gas_burned_iota": compact_num(defi_gas, 2),
                    "tier4_gas_burned_iota": compact_num(rwp_gas + fw_gas, 2),
                    "real_world_projects_gas_iota": compact_num(rwp_gas, 2),
                    "iota_frameworks_gas_iota": compact_num(fw_gas, 2),
                    "net_gas_iota": compact_num(net_gas, 2),
                }
            )

        activity_windows = {
            "7d": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, 7),
            "14d": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, 14),
            "30d": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, 30),
            "90d": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, 90),
            "180d": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, 180),
            "365d": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, 365),
            "all": _aggregate_activity_window(daily_activity_all, last_complete_day_utc, None),
        }

        # Backward-compatible 30d complete UTC days (newest first like previous schema)
        legacy_30d_rows = [
            r
            for r in legacy_daily_complete
            if cutoff_30d_start <= r["day_utc"] <= last_complete_day_utc
        ]
        legacy_30d_desc = list(reversed(legacy_30d_rows))
        totals_30d_legacy = {
            "days_covered": len(legacy_30d_rows),
            "date_range_utc": [legacy_30d_rows[0]["day_utc"], legacy_30d_rows[-1]["day_utc"]]
            if legacy_30d_rows
            else [],
            "complete_utc_days_only": True,
            "total_tx": sum(r["total_tx"] for r in legacy_30d_rows),
            "tier1_system_tx": sum(r["tier1_system_tx"] for r in legacy_30d_rows),
            "fee_paying_ptb_tx": sum(r["fee_paying_ptb_tx"] for r in legacy_30d_rows),
            "tier2_hft_perps_tx": sum(r["tier2_hft_perps_tx"] for r in legacy_30d_rows),
            "tier3_organic_defi_tx": sum(r["tier3_organic_defi_tx"] for r in legacy_30d_rows),
            "tier4_real_world_tx": sum(r["tier4_real_world_tx"] for r in legacy_30d_rows),
            "real_world_projects_tx": sum(r["real_world_projects_tx"] for r in legacy_30d_rows),
            "iota_frameworks_tx": sum(r["iota_frameworks_tx"] for r in legacy_30d_rows),
            "gas_sponsored_all_ptb_tx": sum(
                r["gas_sponsored_all_ptb_tx"] for r in legacy_30d_rows
            ),
            "gas_sponsored_organic_tx": sum(
                r["gas_sponsored_organic_tx"] for r in legacy_30d_rows
            ),
            "gas_burned_iota": round(sum(r["gas_burned_iota"] for r in legacy_30d_rows), 4),
            "tier2_gas_burned_iota": round(
                sum(r["tier2_gas_burned_iota"] for r in legacy_30d_rows), 4
            ),
            "tier3_gas_burned_iota": round(
                sum(r["tier3_gas_burned_iota"] for r in legacy_30d_rows), 4
            ),
            "tier4_gas_burned_iota": round(
                sum(r["tier4_gas_burned_iota"] for r in legacy_30d_rows), 4
            ),
            "net_gas_iota": round(sum(r["net_gas_iota"] for r in legacy_30d_rows), 4),
        }

        # ------------------------------------------------------------------
        # Query 2A: All Non-HFT Dedicated-Package Entities Full-Genesis Daily TX & Gas
        # (Uses package-indexed `iota.move_calls` + generalized Layer-1 deployer pkgs)
        # ------------------------------------------------------------------
        non_hft_cases: list[str] = []
        non_hft_flat_pkgs: list[str] = []
        for ent in non_hft_entities:
            eid = str(ent["id"])
            plist = _ent_all_pkgs(eid)
            if not plist:
                continue
            non_hft_flat_pkgs.extend(plist)
            non_hft_cases.append(f"mc.package IN ({_sql_hex_list(plist)}), '{eid}'")

        q2_non_hft_sql = f"""
WITH raw_ent_txs AS (
    SELECT
        toDate(mc.timestamp) AS day_utc,
        multiIf({", ".join(non_hft_cases)}, 'other') AS entity_id,
        mc.digest AS digest,
        mc.timestamp AS ts
    FROM iota.move_calls AS mc
    WHERE mc.package IN ({_sql_hex_list(list(dict.fromkeys(non_hft_flat_pkgs)))})
    UNION ALL
    SELECT
        toDate(timestamp) AS day_utc,
        'salus-platform' AS entity_id,
        digest,
        timestamp AS ts
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND sender IN ({_sql_hex_list(salus_deployers)})
),
ent_txs AS (
    SELECT
        day_utc,
        entity_id,
        digest,
        max(ts) AS max_ts
    FROM raw_ent_txs
    WHERE entity_id != 'other'
    GROUP BY day_utc, entity_id, digest
),
tx_meta AS (
    SELECT
        digest,
        sender,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS gas_iota
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND digest IN (SELECT DISTINCT digest FROM ent_txs)
)
SELECT
    toString(e.day_utc) AS day_utc,
    e.entity_id AS entity_id,
    count() AS tx_count,
    round(sum(m.gas_iota), 4) AS gas_burned_iota,
    countIf(m.is_sponsored_tx = 1) AS sponsored_tx_count,
    toString(max(e.max_ts)) AS max_ts_utc
FROM ent_txs AS e
LEFT JOIN tx_meta AS m ON e.digest = m.digest
GROUP BY e.day_utc, e.entity_id
ORDER BY e.day_utc ASC, e.entity_id
"""
        non_hft_rows = _exec("non_hft_entities_daily_gas_all_time", q2_non_hft_sql, size=10000)

        non_hft_spon_30d: Counter[str] = Counter()
        for r in non_hft_rows:
            eid = str(r.get("entity_id") or "")
            d_str = str(r.get("day_utc") or "")
            if not eid or eid == "other":
                continue
            _update_last_active(eid, r.get("max_ts_utc"))
            if d_str < server_today_utc:
                tx_c = int(r.get("tx_count") or 0)
                dedicated_daily_tx[eid][d_str] = tx_c
                dedicated_daily_gas[eid][d_str] = float(r.get("gas_burned_iota") or 0.0)
                if d_str >= cutoff_30d_start:
                    non_hft_spon_30d[eid] += int(r.get("sponsored_tx_count") or 0)

        # Reconcile Salus Platform last_active_utc with batch publishes
        salus_last_day = salus_rows[0].get("publish_day_utc") if salus_rows else None
        salus_last_ts = format_iso_utc(
            salus_rows[0].get("publish_timestamp_utc") if salus_rows else None
        )
        if salus_last_ts:
            _update_last_active("salus-platform", salus_last_ts)

        # ------------------------------------------------------------------
        # Query 2C: Shared-Rail Project Attribution (Full Genesis Daily + 30d + Per-Framework Split)
        # Attributes verified projects on shared IOTA Foundation Frameworks
        # (TWIN Era 2, IncucaiID, Siemens/ifak TrustPass, TuringCerts v2) via
        # (sender IN shared_rail_senders OR gas_owner IN shared_rail_sponsors).
        # ------------------------------------------------------------------
        shared_rail_spon_30d: Counter[str] = Counter()
        shared_rail_senders_30d: dict[str, int] = {}
        shared_rail_fw_daily_tx: dict[str, dict[str, dict[str, int]]] = defaultdict(
            lambda: defaultdict(dict)
        )
        shared_rail_fw_daily_gas: dict[str, dict[str, dict[str, float]]] = defaultdict(
            lambda: defaultdict(dict)
        )
        sr_fw_pkgs_map = {
            "iota-notarization": _entity_pkgs(entities_by_id, "iota-notarization"),
            "iota-identity": _entity_pkgs(entities_by_id, "iota-identity"),
            "iota-hierarchies": _entity_pkgs(entities_by_id, "iota-hierarchies"),
            "iota-audit-trails": _entity_pkgs(entities_by_id, "iota-audit-trails"),
        }
        if shared_rail_entities:
            all_sr_senders = list(
                dict.fromkeys(
                    normalize_addr(s)
                    for e in shared_rail_entities
                    for s in (e.get("shared_rail_senders") or [])
                    if s
                )
            )
            all_sr_sponsors = list(
                dict.fromkeys(
                    normalize_addr(s)
                    for e in shared_rail_entities
                    for s in (e.get("shared_rail_sponsors") or [])
                    if s
                )
            )
            cand_parts: list[str] = []
            if all_sr_senders:
                cand_parts.append(f"sender IN ({_sql_hex_list(all_sr_senders)})")
            if all_sr_sponsors:
                cand_parts.append(f"gas_owner IN ({_sql_hex_list(all_sr_sponsors)})")
            cand_filter = " OR ".join(cand_parts)

            sr_cases: list[str] = []
            for sr_ent in shared_rail_entities:
                sr_eid = str(sr_ent["id"])
                ded_pkgs = _entity_pkgs(entities_by_id, sr_eid)
                sr_pred = _shared_rail_predicate_sql(
                    sr_ent,
                    pkg_col="pkgs",
                    exclude_dedicated_pkgs=ded_pkgs or None,
                )
                if sr_pred:
                    sr_cases.append(f"{sr_pred}, '{sr_eid}'")

            if cand_filter and sr_cases:
                q2c_sql = f"""
WITH candidate_txs AS (
    SELECT
        toDate(timestamp) AS day_utc,
        timestamp AS ts,
        sender,
        gas_owner,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS gas_iota,
        move_calls.package AS pkgs
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND ({cand_filter})
),
matched AS (
    SELECT
        day_utc,
        ts,
        sender,
        is_sponsored_tx,
        gas_iota,
        multiIf({", ".join(sr_cases)}, 'other') AS entity_id,
        hasAny(pkgs, [{_sql_hex_list(sr_fw_pkgs_map['iota-notarization'])}]) AS is_notar,
        hasAny(pkgs, [{_sql_hex_list(sr_fw_pkgs_map['iota-identity'])}]) AS is_ident,
        hasAny(pkgs, [{_sql_hex_list(sr_fw_pkgs_map['iota-hierarchies'])}]) AS is_hier,
        hasAny(pkgs, [{_sql_hex_list(sr_fw_pkgs_map['iota-audit-trails'])}]) AS is_audit
    FROM candidate_txs
)
SELECT
    toString(day_utc) AS day_utc,
    entity_id,
    count() AS tx_count,
    round(sum(gas_iota), 4) AS gas_burned_iota,
    countIf(is_sponsored_tx = 1) AS sponsored_tx_count,
    toString(max(ts)) AS max_ts_utc,
    countIf(is_notar) AS notar_tx,
    round(sumIf(gas_iota, is_notar), 4) AS notar_gas,
    countIf(is_ident) AS ident_tx,
    round(sumIf(gas_iota, is_ident), 4) AS ident_gas,
    countIf(is_hier) AS hier_tx,
    round(sumIf(gas_iota, is_hier), 4) AS hier_gas,
    countIf(is_audit) AS audit_tx,
    round(sumIf(gas_iota, is_audit), 4) AS audit_gas
FROM matched
WHERE entity_id != 'other'
GROUP BY day_utc, entity_id
ORDER BY day_utc ASC, entity_id
"""
                sr_rows = _exec("shared_rail_project_attribution", q2c_sql, size=5000)
                for r in sr_rows:
                    eid = str(r.get("entity_id") or "")
                    d_str = str(r.get("day_utc") or "")
                    if not eid or eid == "other":
                        continue
                    _update_last_active(eid, r.get("max_ts_utc"))
                    if d_str < server_today_utc:
                        shared_rail_daily_tx[eid][d_str] = int(r.get("tx_count") or 0)
                        shared_rail_daily_gas[eid][d_str] = float(r.get("gas_burned_iota") or 0.0)
                        if d_str >= cutoff_30d_start:
                            shared_rail_spon_30d[eid] += int(r.get("sponsored_tx_count") or 0)
                        for fw_id, pfx in (
                            ("iota-notarization", "notar"),
                            ("iota-identity", "ident"),
                            ("iota-hierarchies", "hier"),
                            ("iota-audit-trails", "audit"),
                        ):
                            ftx = int(r.get(f"{pfx}_tx") or 0)
                            if ftx > 0:
                                shared_rail_fw_daily_tx[eid][fw_id][d_str] = ftx
                                shared_rail_fw_daily_gas[eid][fw_id][d_str] = float(
                                    r.get(f"{pfx}_gas") or 0.0
                                )

        # ------------------------------------------------------------------
        # Query 2B: Trailing 30 Complete UTC Days Exact Unique Senders & Sponsorship
        # (CTE evaluates each live entity predicate ONCE per row -> ~10-16s)
        # ------------------------------------------------------------------
        q2b_flags: list[str] = []
        q2b_aggs: list[str] = []
        for ent in onchain_entities:
            eid = str(ent["id"])
            col_key = eid.replace("-", "_")
            expr_parts: list[str] = []
            if eid == "salus-platform":
                expr_parts.append(
                    f"(sender IN ({_sql_hex_list(salus_deployers)}) OR hasAny(move_calls.package, [{_sql_hex_list(salus_all_pkgs)}]))"
                )
            else:
                ded_pkgs = _ent_all_pkgs(eid)
                if ded_pkgs:
                    expr_parts.append(
                        f"hasAny(move_calls.package, [{_sql_hex_list(ded_pkgs)}])"
                    )
            sr_expr = _shared_rail_predicate_sql(ent, pkg_col="move_calls.package")
            if sr_expr:
                expr_parts.append(sr_expr)
            if not expr_parts:
                continue
            expr = f"({' OR '.join(expr_parts)})" if len(expr_parts) > 1 else expr_parts[0]
            q2b_flags.append(f"{expr} AS f_{col_key}")
            q2b_aggs.append(f"countIf(f_{col_key}) AS {col_key}__tx")
            q2b_aggs.append(f"uniqExactIf(sender, f_{col_key}) AS {col_key}__senders")
            q2b_aggs.append(
                f"countIf(f_{col_key} AND is_sponsored_tx = 1) AS {col_key}__sponsored"
            )
            q2b_aggs.append(
                f"countIf(f_{col_key} AND status = 'success') AS {col_key}__success"
            )
            q2b_aggs.append(
                f"if(countIf(f_{col_key}) > 0, round(quantile(0.5)(if(f_{col_key}, tx_gas_iota, NULL)), 6), 0.0) AS {col_key}__med_gas"
            )

        q2b_sql = f"""
WITH flagged AS (
    SELECT
        sender,
        is_sponsored_tx,
        status,
        gas_used_computation_cost / 1e9 AS tx_gas_iota,
        {", ".join(q2b_flags)}
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{cutoff_30d_start}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
)
SELECT
    count() AS total_ptb_tx,
    uniqExact(sender) AS total_ptb_unique_senders,
    {", ".join(q2b_aggs)}
FROM flagged
"""
        q2b_rows = _exec("entity_senders_sponsored_30d_complete", q2b_sql, size=10)
        summary_30d_raw = q2b_rows[0] if q2b_rows else {}

        # ------------------------------------------------------------------
        # Query 11A & 11B (Layers 2 & 3): JUMBO BLOCK Schema-Verified Event
        # Discovery, Per-Plant Telemetry, Anti-Spoofing & Complete-UTC Uptime
        # ------------------------------------------------------------------
        jb_entity = entities_by_id.get("jumbo-block") or {}
        jb_verified_pkg_roles: dict[str, str] = {}
        for jp in jb_entity.get("packages") or []:
            jpa = normalize_addr(jp.get("address"))
            if jpa:
                rraw = str(jp.get("role") or "")
                jb_verified_pkg_roles[jpa] = "pre_launch" if rraw.startswith("pre_launch") else "prod"
        for disc_jpa in jumbo_all_pkgs:
            if disc_jpa and disc_jpa not in jb_verified_pkg_roles:
                jb_verified_pkg_roles[disc_jpa] = "prod"

        jb_tx_all_complete = sum((dedicated_daily_tx.get("jumbo-block") or {}).values())
        jb_gas_all_complete = sum((dedicated_daily_gas.get("jumbo-block") or {}).values())
        jb_avg_gas_iota = (
            jb_gas_all_complete / jb_tx_all_complete if jb_tx_all_complete > 0 else 0.001
        )

        jumbo_anchor_telemetry: dict[str, Any] | None = None
        if jb_entity:
            jb_abi_scan_sql = """
SELECT
    package_id,
    module,
    count() AS total_anchored_events,
    countIf(
        JSONHas(fields, 'plant')
        AND JSONHas(fields, 'prev')
        AND JSONHas(fields, 'from_ms')
        AND JSONHas(fields, 'to_ms')
        AND JSONHas(fields, 'seq')
        AND JSONHas(fields, 'count')
    ) AS abi_matched_events,
    toString(min(timestamp)) AS first_seen_utc,
    toString(max(timestamp)) AS last_seen_utc
FROM iota.events
WHERE type LIKE '%::anchor::Anchored'
GROUP BY package_id, module
ORDER BY abi_matched_events DESC, total_anchored_events DESC
"""
            jb_daily_events_sql = """
SELECT
    toString(toDate(timestamp)) AS day_utc,
    package_id,
    sender,
    JSONExtractRaw(fields, 'plant') AS plant_raw,
    count() AS anchors,
    uniqExact(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'seq'), '"'))) AS uniq_seq_count,
    min(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'seq'), '"'))) AS min_seq,
    max(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'seq'), '"'))) AS max_seq,
    sum(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'count'), '"'))) AS anchored_records,
    toString(min(timestamp)) AS first_ts_utc,
    toString(max(timestamp)) AS last_ts_utc
FROM iota.events
WHERE type LIKE '%::anchor::Anchored'
  AND JSONHas(fields, 'plant')
  AND JSONHas(fields, 'prev')
  AND JSONHas(fields, 'from_ms')
  AND JSONHas(fields, 'to_ms')
  AND JSONHas(fields, 'seq')
  AND JSONHas(fields, 'count')
GROUP BY day_utc, package_id, sender, plant_raw
ORDER BY day_utc ASC, package_id ASC
"""
            try:
                jb_abi_rows = _exec("jb_anchor_abi_scan", jb_abi_scan_sql, size=200)
                jb_daily_ev_rows = _exec("jb_anchor_events_daily", jb_daily_events_sql, size=5000)
                jumbo_anchor_telemetry = _build_jumbo_anchor_telemetry(
                    daily_rows=jb_daily_ev_rows,
                    abi_scan_rows=jb_abi_rows,
                    jb_entity=jb_entity,
                    verified_pkg_roles=jb_verified_pkg_roles,
                    newly_discovered_pkgs=newly_discovered_by_eid.get("jumbo-block", []),
                    server_today_utc=server_today_utc,
                    last_complete_day_utc=last_complete_day_utc,
                    data_source="sentio_events",
                    avg_gas_per_anchor_iota=jb_avg_gas_iota,
                )
            except Exception:  # noqa: BLE001
                jumbo_anchor_telemetry = fetch_jumbo_block_anchor_telemetry_rpc_fallback(
                    jb_entity=jb_entity,
                    server_today_utc=server_today_utc,
                    last_complete_day_utc=last_complete_day_utc,
                )

        # Build individual entity records across 30d/90d/180d/all + 180d complete daily_series
        daily_series_dates_180d = _date_list_inclusive(cutoff_180d_start, last_complete_day_utc)

        groups_out: dict[str, list[dict[str, Any]]] = {
            "real_world_project": [],
            "iota_framework": [],
            "hft_fee_paying": [],
            "defi_bridge_infra": [],
        }
        legacy_protocols: list[dict[str, Any]] = []
        real_world_last_seen: dict[str, dict[str, Any]] = {}

        onchain_id_set = {str(e["id"]) for e in onchain_entities}

        for ent in all_entities:
            egroup = str(ent.get("entity_group") or "")
            if egroup not in groups_out:
                continue
            eid = str(ent["id"])
            col_key = eid.replace("-", "_")

            if eid not in onchain_id_set:
                # Ecosystem shared-rail or pre-mainnet watchlist entity (explicitly non-claiming)
                entry: dict[str, Any] = {
                    "id": eid,
                    "name": ent["name"],
                    "entity_group": egroup,
                    "short_description": ent.get("short_description", ""),
                    "status": ent.get("status"),
                    "tracking_mode": ent.get("tracking_mode"),
                    "tx_30d": None,
                    "tx_90d": None,
                    "tx_180d": None,
                    "tx_360d": None,
                    "tx_all": None,
                    "dedicated_tx_30d": None,
                    "dedicated_tx_90d": None,
                    "dedicated_tx_180d": None,
                    "dedicated_tx_360d": None,
                    "dedicated_tx_all": None,
                    "shared_rail_tx_30d": None,
                    "shared_rail_tx_90d": None,
                    "shared_rail_tx_180d": None,
                    "shared_rail_tx_360d": None,
                    "shared_rail_tx_all": None,
                    "unique_senders_30d": None,
                    "sponsored_tx_30d": None,
                    "sponsored_pct_30d": None,
                    "gas_burned_30d_iota": None,
                    "gas_burned_90d_iota": None,
                    "gas_burned_180d_iota": None,
                    "gas_burned_360d_iota": None,
                    "gas_burned_all_iota": None,
                    "last_active_utc": None,
                    "daily_series": [],
                }
                if ent.get("depends_on"):
                    entry["depends_on"] = ent["depends_on"]
                groups_out[egroup].append(entry)
                continue

            ded_tx_map = dedicated_daily_tx.get(eid) or {}
            ded_gas_map = dedicated_daily_gas.get(eid) or {}
            sr_tx_map = shared_rail_daily_tx.get(eid) or {}
            sr_gas_map = shared_rail_daily_gas.get(eid) or {}

            all_ent_days = set(ded_tx_map.keys()) | set(sr_tx_map.keys())
            ded_30 = ded_90 = ded_180 = ded_360 = ded_all = 0
            sr_30 = sr_90 = sr_180 = sr_360 = sr_all = 0
            ded_gas_30 = ded_gas_90 = ded_gas_180 = ded_gas_360 = ded_gas_all = 0.0
            sr_gas_30 = sr_gas_90 = sr_gas_180 = sr_gas_360 = sr_gas_all = 0.0

            for d_str in all_ent_days:
                d_tx = ded_tx_map.get(d_str, 0)
                s_tx = sr_tx_map.get(d_str, 0)
                d_gas = ded_gas_map.get(d_str, 0.0)
                s_gas = sr_gas_map.get(d_str, 0.0)

                if d_tx or s_tx:
                    entity_daily_tx[eid][d_str] = d_tx + s_tx
                    entity_daily_gas[eid][d_str] = d_gas + s_gas

                ded_all += d_tx
                sr_all += s_tx
                ded_gas_all += d_gas
                sr_gas_all += s_gas
                if d_str >= cutoff_360d_start:
                    ded_360 += d_tx
                    sr_360 += s_tx
                    ded_gas_360 += d_gas
                    sr_gas_360 += s_gas
                if d_str >= cutoff_180d_start:
                    ded_180 += d_tx
                    sr_180 += s_tx
                    ded_gas_180 += d_gas
                    sr_gas_180 += s_gas
                if d_str >= cutoff_90d_start:
                    ded_90 += d_tx
                    sr_90 += s_tx
                    ded_gas_90 += d_gas
                    sr_gas_90 += s_gas
                if d_str >= cutoff_30d_start:
                    ded_30 += d_tx
                    sr_30 += s_tx
                    ded_gas_30 += d_gas
                    sr_gas_30 += s_gas

            tx_30 = ded_30 + sr_30
            tx_90 = ded_90 + sr_90
            tx_180 = ded_180 + sr_180
            tx_360 = ded_360 + sr_360
            tx_all = ded_all + sr_all
            gas_30 = ded_gas_30 + sr_gas_30
            gas_90 = ded_gas_90 + sr_gas_90
            gas_180 = ded_gas_180 + sr_gas_180
            gas_360 = ded_gas_360 + sr_gas_360
            gas_all = ded_gas_all + sr_gas_all

            senders_30 = int(
                summary_30d_raw.get(f"{col_key}__senders")
                if f"{col_key}__senders" in summary_30d_raw
                else shared_rail_senders_30d.get(eid, 0)
            )
            spon_30 = int(
                summary_30d_raw.get(f"{col_key}__sponsored")
                if f"{col_key}__sponsored" in summary_30d_raw
                else (non_hft_spon_30d.get(eid, 0) + shared_rail_spon_30d.get(eid, 0))
            )
            spon_pct_30 = round((spon_30 / tx_30) * 100.0, 2) if tx_30 > 0 else 0.0
            q2b_tx_30 = int(summary_30d_raw.get(f"{col_key}__tx") or tx_30)
            succ_30 = int(summary_30d_raw.get(f"{col_key}__success") or 0)
            succ_rate_30 = (
                round(min(100.0, (succ_30 / q2b_tx_30) * 100.0), 2)
                if q2b_tx_30 > 0
                else None
            )
            raw_med_gas = summary_30d_raw.get(f"{col_key}__med_gas")
            med_gas_30: float | None = None
            if raw_med_gas is not None and q2b_tx_30 > 0:
                try:
                    fv = float(raw_med_gas)
                    if math.isfinite(fv) and fv >= 0.0:
                        med_gas_30 = round(fv, 6)
                except (ValueError, TypeError):
                    med_gas_30 = None
            last_active_utc = last_active_by_eid.get(eid)

            merged_day_tx = entity_daily_tx.get(eid) or {}
            daily_series = (
                [merged_day_tx.get(d, 0) for d in daily_series_dates_180d]
                if tx_180 > 0
                else []
            )

            entry = {
                "id": eid,
                "name": ent["name"],
                "entity_group": egroup,
                "short_description": ent.get("short_description", ""),
                "status": ent.get("status"),
                "tracking_mode": ent.get("tracking_mode"),
                "tx_30d": tx_30,
                "tx_90d": tx_90,
                "tx_180d": tx_180,
                "tx_360d": tx_360,
                "tx_all": tx_all,
                "dedicated_tx_30d": ded_30,
                "dedicated_tx_90d": ded_90,
                "dedicated_tx_180d": ded_180,
                "dedicated_tx_360d": ded_360,
                "dedicated_tx_all": ded_all,
                "shared_rail_tx_30d": sr_30,
                "shared_rail_tx_90d": sr_90,
                "shared_rail_tx_180d": sr_180,
                "shared_rail_tx_360d": sr_360,
                "shared_rail_tx_all": sr_all,
                "unique_senders_30d": senders_30,
                "sponsored_tx_30d": spon_30,
                "sponsored_pct_30d": spon_pct_30,
                "success_tx_30d": succ_30 if q2b_tx_30 > 0 else 0,
                "success_rate_30d_pct": succ_rate_30,
                "median_gas_30d_iota": med_gas_30,
                "gas_burned_30d_iota": round(gas_30, 4),
                "gas_burned_90d_iota": round(gas_90, 4),
                "gas_burned_180d_iota": round(gas_180, 4),
                "gas_burned_360d_iota": round(gas_360, 4),
                "gas_burned_all_iota": round(gas_all, 4),
                "dedicated_gas_all_iota": round(ded_gas_all, 4),
                "shared_rail_gas_all_iota": round(sr_gas_all, 4),
                "last_active_utc": last_active_utc,
                "daily_series": daily_series,
            }
            if eid in shared_rail_id_set and tx_180 > 0:
                src_split: dict[str, list[int]] = {}
                ded_arr = [ded_tx_map.get(d, 0) for d in daily_series_dates_180d]
                if any(ded_arr):
                    src_split["dedicated"] = ded_arr
                fw_map_for_ent = shared_rail_fw_daily_tx.get(eid) or {}
                for fw_id in (
                    "iota-notarization",
                    "iota-identity",
                    "iota-hierarchies",
                    "iota-audit-trails",
                ):
                    fday = fw_map_for_ent.get(fw_id) or {}
                    farr = [fday.get(d, 0) for d in daily_series_dates_180d]
                    if any(farr):
                        src_split[fw_id] = farr
                if src_split:
                    entry["daily_source_split"] = src_split
            if ent.get("depends_on"):
                entry["depends_on"] = ent["depends_on"]
            if ent.get("case_study"):
                entry["case_study"] = ent["case_study"]
            if ent.get("watchlist_2027"):
                entry["watchlist_2027"] = ent["watchlist_2027"]
            if eid == "jumbo-block" and jumbo_anchor_telemetry is not None:
                entry["anchor_telemetry"] = jumbo_anchor_telemetry
            groups_out[egroup].append(entry)

            if egroup in ("real_world_project", "iota_framework") and last_active_utc:
                real_world_last_seen[col_key] = {
                    "entity_id": eid,
                    "entity_group": egroup,
                    "historical_tx_count": tx_all,
                    "last_seen_day_utc": last_active_utc[:10],
                    "last_seen_utc": last_active_utc,
                }

            legacy_entry: dict[str, Any] = {
                "id": col_key,
                "entity_id": eid,
                "label": ent["name"],
                "entity_group": egroup,
                "short_description": ent.get("short_description", ""),
                "signal_tier": ent.get("signal_tier"),
                "tx_count_30d": tx_30,
                "tx_count_90d": tx_90,
                "tx_count_180d": tx_180,
                "tx_count_360d": tx_360,
                "tx_count_all": tx_all,
                "dedicated_tx_all": ded_all,
                "shared_rail_tx_all": sr_all,
                "unique_senders_30d": senders_30,
                "sponsored_tx_count_30d": spon_30,
                "sponsored_pct_30d": spon_pct_30,
                "gas_burned_iota_30d": round(gas_30, 4),
                "gas_burned_iota_360d": round(gas_360, 4),
                "gas_burned_iota_all": round(gas_all, 4),
            }
            if last_active_utc:
                legacy_entry["last_seen_day_utc"] = last_active_utc[:10]
                legacy_entry["last_seen_utc"] = last_active_utc
                legacy_entry["historical_tx_count"] = tx_all
            legacy_protocols.append(legacy_entry)

        # Sort each entity group cleanly (live attributed by 30d -> all-time; watchlist last)
        for gname in groups_out:
            groups_out[gname].sort(
                key=lambda r: (
                    1 if r["status"] in LIVE_ENTITY_STATUSES else 0,
                    r["tx_30d"] if r["tx_30d"] is not None else -1,
                    r["tx_all"] if r["tx_all"] is not None else -1,
                    r["name"],
                ),
                reverse=True,
            )
        legacy_protocols.sort(key=lambda r: (r["tx_count_30d"], r["tx_count_all"]), reverse=True)

        group_totals: dict[str, dict[str, Any]] = {}
        for gname, items in groups_out.items():
            live_items = [x for x in items if x["tx_all"] is not None]
            group_totals[gname] = {
                "entity_count_total": len(items),
                "entity_count_verified_live": len(live_items),
                "sum_entity_tx_30d": sum(x["tx_30d"] or 0 for x in live_items),
                "sum_entity_tx_90d": sum(x["tx_90d"] or 0 for x in live_items),
                "sum_entity_tx_180d": sum(x["tx_180d"] or 0 for x in live_items),
                "sum_entity_tx_360d": sum(x.get("tx_360d") or 0 for x in live_items),
                "sum_entity_tx_all": sum(x["tx_all"] or 0 for x in live_items),
                "sum_entity_gas_30d_iota": round(
                    sum(x["gas_burned_30d_iota"] or 0.0 for x in live_items), 4
                ),
                "sum_entity_gas_all_iota": round(
                    sum(x["gas_burned_all_iota"] or 0.0 for x in live_items), 4
                ),
            }

        # ------------------------------------------------------------------
        # Query 3: Long-Horizon Honest Daily CEX & Cluster Flows (187 Complete UTC Days)
        # ------------------------------------------------------------------
        cex_rows_cfg: list[tuple[str, str]] = []
        named_flow_ids: list[str] = []
        cluster_flow_ids: list[str] = []
        excluded_addrs: list[str] = []
        for ex in cex_doc.get("exchanges", []):
            ex_id = str(ex["id"])
            if ex.get("status") in ("verified_live", "partial_legacy_only"):
                wallets = ex.get("wallets") or []
                if wallets:
                    named_flow_ids.append(ex_id)
                for w in wallets:
                    cex_rows_cfg.append((ex_id, str(w["address"]).strip().lower()))
            for excl in ex.get("excluded_addresses") or []:
                excluded_addrs.append(str(excl["address"]).strip().lower())
        for cl in cex_doc.get("unattributed_clusters", []):
            cl_id = str(cl["id"])
            wallets = cl.get("wallets") or []
            if wallets:
                cluster_flow_ids.append(cl_id)
            for w in wallets:
                cex_rows_cfg.append((cl_id, str(w["address"]).strip().lower()))
            for excl in cl.get("excluded_addresses") or []:
                excluded_addrs.append(str(excl["address"]).strip().lower())
        excluded_addrs = list(dict.fromkeys(excluded_addrs))

        named_flow_id_set = set(named_flow_ids)
        cluster_flow_id_set = set(cluster_flow_ids)

        cex_union = "\n    UNION ALL ".join(
            f"SELECT '{ex_id}' AS exchange_id, '{addr}' AS addr"
            for ex_id, addr in cex_rows_cfg
        )
        excl_clause = (
            f"AND b.owner_address NOT IN ({_sql_hex_list(excluded_addrs)})"
            if excluded_addrs
            else ""
        )
        cex_start_date = (today_date - timedelta(days=187)).strftime("%Y-%m-%d")

        cex_flows_sql = f"""
WITH cex_wallets AS (
    {cex_union}
),
cex_bc AS (
    SELECT
        toDate(b.timestamp) AS day_utc,
        b.digest AS digest,
        cw.exchange_id AS exchange_id,
        b.owner_address AS owner_address,
        toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9 AS delta_iota
    FROM iota.balance_changes AS b
    INNER JOIN cex_wallets AS cw ON b.owner_address = cw.addr
    WHERE toDate(b.timestamp) >= toDate('{cex_start_date}')
      AND b.coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
      {excl_clause}
),
cex_tx_meta AS (
    SELECT
        digest,
        gas_owner,
        is_sponsored_tx
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{cex_start_date}')
      AND digest IN (SELECT DISTINCT digest FROM cex_bc)
),
tx_exchange_deltas AS (
    SELECT
        b.day_utc AS day_utc,
        b.digest AS digest,
        b.exchange_id AS exchange_id,
        sum(b.delta_iota) AS net_delta_iota,
        (uniqExact(b.owner_address) > 1 AND sumIf(b.delta_iota, b.delta_iota > 0) > 0 AND sumIf(-b.delta_iota, b.delta_iota < 0) > 0) AS has_internal_leg,
        any(t.is_sponsored_tx) AS is_sponsored_tx,
        max(if(gw.addr != '', 1, 0)) AS is_cex_gas_sponsor
    FROM cex_bc AS b
    LEFT JOIN cex_tx_meta AS t ON b.digest = t.digest
    LEFT JOIN cex_wallets AS gw ON t.gas_owner = gw.addr AND b.exchange_id = gw.exchange_id
    GROUP BY b.day_utc, b.digest, b.exchange_id
)
SELECT
    toString(day_utc) AS day_utc,
    exchange_id,
    round(sumIf(net_delta_iota, net_delta_iota > 0 AND NOT has_internal_leg), 4) AS inflow_iota,
    round(sumIf(net_delta_iota, net_delta_iota > 0 AND NOT has_internal_leg AND is_sponsored_tx = 1 AND is_cex_gas_sponsor = 1), 4) AS sweep_inflow_iota,
    round(sumIf(-net_delta_iota, net_delta_iota < 0 AND NOT has_internal_leg), 4) AS outflow_iota,
    round(sumIf(net_delta_iota, NOT has_internal_leg), 4) AS netflow_iota,
    countIf(net_delta_iota > 0 AND NOT has_internal_leg) AS inflow_tx_count,
    countIf(net_delta_iota < 0 AND NOT has_internal_leg) AS outflow_tx_count,
    countIf(has_internal_leg) AS excluded_internal_rebalance_tx_count
FROM tx_exchange_deltas
GROUP BY day_utc, exchange_id
ORDER BY day_utc ASC, exchange_id
"""
        cex_raw_rows = _exec("daily_cex_flows_187d", cex_flows_sql, size=5000)

        # Strictly exclude partial current UTC day from CEX flow arrays & totals
        cex_complete_rows = [
            r for r in cex_raw_rows if str(r.get("day_utc") or "") < server_today_utc
        ]
        cex_partial_today_rows = [
            r for r in cex_raw_rows if str(r.get("day_utc") or "") >= server_today_utc
        ]
        cex_complete_compact = [
            {
                "d": str(r["day_utc"]),
                "ex": str(r["exchange_id"]),
                "grp": "cluster" if str(r["exchange_id"]) in cluster_flow_id_set else "named",
                "in": compact_num(r.get("inflow_iota"), 2),
                "swp": compact_num(r.get("sweep_inflow_iota"), 2),
                "out": compact_num(r.get("outflow_iota"), 2),
                "net": compact_num(r.get("netflow_iota"), 2),
                "in_n": int(r.get("inflow_tx_count") or 0),
                "out_n": int(r.get("outflow_tx_count") or 0),
                "excl_n": int(r.get("excluded_internal_rebalance_tx_count") or 0),
            }
            for r in cex_complete_rows
        ]
        # Backward-compatible 30d daily rows strictly scoped to named verified exchanges
        cex_legacy_30d_desc = list(
            reversed(
                [
                    {
                        "day_utc": str(r["day_utc"]),
                        "exchange_id": str(r["exchange_id"]),
                        "inflow_iota": compact_num(r.get("inflow_iota"), 2),
                        "sweep_inflow_iota": compact_num(r.get("sweep_inflow_iota"), 2),
                        "outflow_iota": compact_num(r.get("outflow_iota"), 2),
                        "netflow_iota": compact_num(r.get("netflow_iota"), 2),
                        "inflow_tx_count": int(r.get("inflow_tx_count") or 0),
                        "outflow_tx_count": int(r.get("outflow_tx_count") or 0),
                        "excluded_internal_rebalance_tx_count": int(
                            r.get("excluded_internal_rebalance_tx_count") or 0
                        ),
                    }
                    for r in cex_complete_rows
                    if str(r.get("day_utc") or "") >= cutoff_30d_start
                    and str(r.get("exchange_id") or "") in named_flow_id_set
                ]
            )
        )

        salus_30d = [
            r for r in salus_rows if cutoff_30d_start <= str(r.get("publish_day_utc") or "") < server_today_utc
        ]
        salus_90d = [
            r for r in salus_rows if cutoff_90d_start <= str(r.get("publish_day_utc") or "") < server_today_utc
        ]
        salus_180d = [
            r for r in salus_rows if cutoff_180d_start <= str(r.get("publish_day_utc") or "") < server_today_utc
        ]

        # ------------------------------------------------------------------
        # Query 4: Historical REAL Markets USDT0 Collateral Vault Daily Flows
        # ------------------------------------------------------------------
        rm_primary_vault_id = str(
            entities_by_id["real-markets-primary"]["shared_objects"]["usdt0_vault"]
        ).strip().lower()
        rm_secondary_vault_id = str(
            entities_by_id["real-markets-secondary"]["shared_objects"]["usdt0_vault"]
        ).strip().lower()
        usdt0_coin_type = str(
            (entities_by_id["usdt0"].get("coin_types") or [""])[0]
        ).strip()

        rm_vault_sql = f"""
WITH usdt_bc AS (
    SELECT
        digest,
        toDate(timestamp) AS day_utc,
        -sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e6) AS vault_delta_usd
    FROM iota.balance_changes
    WHERE coin_type = '{usdt0_coin_type}'
    GROUP BY digest, day_utc
),
vault_txs AS (
    SELECT DISTINCT
        digest,
        if(object_id = '{rm_primary_vault_id}', 'primary', 'secondary') AS vault
    FROM iota.object_changes
    WHERE object_id IN ('{rm_primary_vault_id}', '{rm_secondary_vault_id}')
      AND digest IN (SELECT digest FROM usdt_bc)
)
SELECT
    toString(b.day_utc) AS day_utc,
    v.vault AS vault,
    round(sumIf(b.vault_delta_usd, b.vault_delta_usd > 0), 6) AS deposit_usd,
    round(sumIf(-b.vault_delta_usd, b.vault_delta_usd < 0), 6) AS withdraw_usd,
    round(sum(b.vault_delta_usd), 6) AS net_delta_usd,
    count() AS tx_count
FROM vault_txs AS v
INNER JOIN usdt_bc AS b ON v.digest = b.digest
GROUP BY b.day_utc, v.vault
ORDER BY b.day_utc ASC, v.vault
"""
        rm_vault_raw_rows = _exec("real_markets_usdt0_vault_daily", rm_vault_sql, size=2000)
        rm_vault_complete_rows: list[dict[str, Any]] = []
        rm_partial_primary_delta = 0.0
        rm_partial_secondary_delta = 0.0
        for vr in rm_vault_raw_rows:
            d_str = str(vr.get("day_utc") or "")
            vault_name = str(vr.get("vault") or "")
            net_usd = float(vr.get("net_delta_usd") or 0.0)
            if d_str >= server_today_utc:
                if vault_name == "primary":
                    rm_partial_primary_delta += net_usd
                elif vault_name == "secondary":
                    rm_partial_secondary_delta += net_usd
                continue
            rm_vault_complete_rows.append(
                {
                    "day_utc": d_str,
                    "vault": vault_name,
                    "deposit_usd": float(vr.get("deposit_usd") or 0.0),
                    "withdraw_usd": float(vr.get("withdraw_usd") or 0.0),
                    "net_delta_usd": net_usd,
                    "tx_count": int(vr.get("tx_count") or 0),
                }
            )

        # ------------------------------------------------------------------
        # Query 5 (Upgraded — Module 4): 360-Day Genesis Whales Dossiers
        # Two-step partition-pruned queries: 5A balance_changes for the 10
        # tracked wallets -> 5B exact active day_utc & digest literals for
        # counterparties + Move call signatures (~2.0k SU total).
        # ------------------------------------------------------------------
        known_addr_labels = _build_known_address_labels(
            cex_doc, genesis_whales_doc, active_validators
        )
        cutoff_360d_start = (today_date - timedelta(days=360)).strftime("%Y-%m-%d")

        whale_addrs = list(
            dict.fromkeys(
                normalize_addr(w["address"])
                for w in ((genesis_whales_doc or {}).get("wallets") or [])
                if w.get("address")
            )
        )
        genesis_whale_deltas: dict[str, dict[str, Any]] = {}
        genesis_whale_dossiers_raw: dict[str, dict[str, Any]] = {}
        if whale_addrs:
            whales_act_sql = f"""
SELECT
    owner_address,
    toString(toDate(timestamp)) AS day_utc,
    toString(timestamp) AS ts_utc,
    digest,
    round(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE owner_address IN ({_sql_hex_list(whale_addrs)})
  AND coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
ORDER BY timestamp DESC
"""
            w_act_rows = _exec("genesis_whales_365d_activity", whales_act_sql, size=10000)

            whale_tx_by_addr: dict[str, list[dict[str, Any]]] = defaultdict(list)
            whale_daily_deltas: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))
            whale_partial_delta: dict[str, float] = defaultdict(float)
            whale_last_active: dict[str, str] = {}
            whale_360_days_set: set[str] = set()
            whale_360_digests_set: set[str] = set()
            whale_digest_deltas: dict[tuple[str, str], float] = defaultdict(float)

            for wr in w_act_rows:
                waddr = normalize_addr(wr.get("owner_address"))
                if not waddr:
                    continue
                d_str = str(wr.get("day_utc") or "")
                ts_iso = format_iso_utc(wr.get("ts_utc"))
                dig = str(wr.get("digest") or "")
                delta_v = float(wr.get("delta_iota") or 0.0)
                if ts_iso:
                    prev_ts = whale_last_active.get(waddr)
                    if not prev_ts or ts_iso > prev_ts:
                        whale_last_active[waddr] = ts_iso
                if d_str >= server_today_utc:
                    whale_partial_delta[waddr] += delta_v
                    continue
                whale_daily_deltas[waddr][d_str] += delta_v
                if d_str >= cutoff_360d_start:
                    whale_tx_by_addr[waddr].append(
                        {
                            "day_utc": d_str,
                            "ts_utc": ts_iso or f"{d_str}T00:00:00Z",
                            "digest": dig,
                            "delta_iota": delta_v,
                        }
                    )
                    if dig:
                        whale_360_days_set.add(d_str)
                        whale_360_digests_set.add(dig)
                        whale_digest_deltas[(waddr, dig)] += delta_v

            # Step 5B: Partition-pruned counterparties & Move call signatures
            cp_by_digest: dict[str, list[tuple[str, float]]] = defaultdict(list)
            mc_by_digest: dict[str, list[str]] = defaultdict(list)
            digests_sorted = sorted(whale_360_digests_set)
            days_sorted = sorted(whale_360_days_set)
            if digests_sorted and days_sorted:
                days_lit = ", ".join(f"toDate('{d}')" for d in days_sorted)
                for chunk_idx in range(0, len(digests_sorted), 500):
                    dchunk = digests_sorted[chunk_idx : chunk_idx + 500]
                    dig_lit = ", ".join(f"'{d}'" for d in dchunk)
                    sfx = "" if chunk_idx == 0 else f"_p{chunk_idx // 500 + 1}"
                    q_cp = f"""
SELECT
    digest,
    owner_address,
    round(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE toDate(timestamp) IN ({days_lit})
  AND digest IN ({dig_lit})
  AND coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
"""
                    for cpr in _exec(f"genesis_whales_counterparties_360d{sfx}", q_cp, size=10000):
                        dig = str(cpr.get("digest") or "")
                        caddr = normalize_addr(cpr.get("owner_address"))
                        if dig and caddr:
                            cp_by_digest[dig].append((caddr, float(cpr.get("delta_iota") or 0.0)))

                    q_mc = f"""
SELECT
    digest,
    groupUniqArray(concat(module, '::', function)) AS funcs
FROM iota.move_calls
WHERE toDate(timestamp) IN ({days_lit})
  AND digest IN ({dig_lit})
GROUP BY digest
"""
                    for mcr in _exec(f"genesis_whales_move_calls_360d{sfx}", q_mc, size=5000):
                        dig = str(mcr.get("digest") or "")
                        if dig:
                            mc_by_digest[dig].extend(
                                [str(f) for f in (mcr.get("funcs") or []) if f]
                            )

            for waddr in whale_addrs:
                in_30 = out_30 = in_180 = out_180 = in_360 = out_360 = 0.0
                for txr in whale_tx_by_addr.get(waddr) or []:
                    d_str = txr["day_utc"]
                    dv = float(txr["delta_iota"])
                    if dv > 0:
                        in_360 += dv
                        if d_str >= cutoff_180d_start:
                            in_180 += dv
                        if d_str >= cutoff_30d_start:
                            in_30 += dv
                    elif dv < 0:
                        out_360 += -dv
                        if d_str >= cutoff_180d_start:
                            out_180 += -dv
                        if d_str >= cutoff_30d_start:
                            out_30 += -dv

                d30_net = round(in_30 - out_30, 4)
                d180_net = round(in_180 - out_180, 4)
                d360_net = round(in_360 - out_360, 4)
                genesis_whale_deltas[waddr] = {
                    "delta_30d_iota": d30_net,
                    "delta_180d_iota": d180_net,
                    "last_active_utc": whale_last_active.get(waddr),
                }

                # Aggregate staking/timelock ops, counterparties & recent significant TXs
                ops = {
                    "add_stake": {"count": 0, "volume_iota": 0.0},
                    "withdraw_stake": {"count": 0, "volume_iota": 0.0},
                    "timelock_unlock": {"count": 0, "volume_iota": 0.0},
                    "timelocked_staking_ops": {"count": 0, "volume_iota": 0.0},
                }
                cp_stats: dict[str, dict[str, Any]] = defaultdict(
                    lambda: {"tx_count": 0, "sent_to_iota": 0.0, "recv_from_iota": 0.0}
                )

                # Deduplicate per digest for this wallet (newest first)
                seen_digests: set[str] = set()
                wallet_digests_desc: list[dict[str, Any]] = []
                for txr in whale_tx_by_addr.get(waddr) or []:
                    dig = txr["digest"]
                    if not dig or dig in seen_digests:
                        continue
                    seen_digests.add(dig)
                    w_delta = whale_digest_deltas.get((waddr, dig), txr["delta_iota"])
                    funcs = set(mc_by_digest.get(dig) or [])
                    abs_vol = abs(w_delta)

                    is_add_stake = any("iota_system::request_add_stake" in f for f in funcs)
                    is_wd_stake = any("iota_system::request_withdraw_stake" in f for f in funcs)
                    is_tl_unlock = any(
                        f in ("timelock::unlock", "timelocked_staking::unlock") for f in funcs
                    )
                    is_tl_stake = any(
                        f.startswith("timelocked_staking::") and f != "timelocked_staking::unlock"
                        for f in funcs
                    )
                    if is_add_stake:
                        ops["add_stake"]["count"] += 1
                        ops["add_stake"]["volume_iota"] += abs_vol
                    if is_wd_stake:
                        ops["withdraw_stake"]["count"] += 1
                        ops["withdraw_stake"]["volume_iota"] += abs_vol
                    if is_tl_unlock:
                        ops["timelock_unlock"]["count"] += 1
                        ops["timelock_unlock"]["volume_iota"] += abs_vol
                    if is_tl_stake:
                        ops["timelocked_staking_ops"]["count"] += 1
                        ops["timelocked_staking_ops"]["volume_iota"] += abs_vol

                    if is_tl_unlock:
                        action_label = "Timelock Unlock"
                    elif is_tl_stake:
                        action_label = "Timelocked Staking"
                    elif is_add_stake:
                        action_label = "Add Stake"
                    elif is_wd_stake:
                        action_label = "Withdraw Stake"
                    elif w_delta < 0:
                        action_label = "Transfer Out"
                    elif w_delta > 0:
                        action_label = "Transfer In"
                    else:
                        action_label = "Move Call"

                    # Counterparties on opposite side of this TX
                    other_legs = [
                        (caddr, cdelta)
                        for caddr, cdelta in (cp_by_digest.get(dig) or [])
                        if caddr != waddr and abs(cdelta) >= 0.05
                    ]
                    primary_cp_addr: str | None = None
                    if w_delta < 0:
                        pos_legs = [(ca, cd) for ca, cd in other_legs if cd > 0]
                        pos_sum = sum(cd for _, cd in pos_legs)
                        if pos_legs and pos_sum > 0:
                            primary_cp_addr = max(pos_legs, key=lambda x: x[1])[0]
                            for ca, cd in pos_legs:
                                alloc = min(-w_delta, pos_sum) * (cd / pos_sum)
                                cp_stats[ca]["tx_count"] += 1
                                cp_stats[ca]["sent_to_iota"] += alloc
                    elif w_delta > 0:
                        neg_legs = [(ca, -cd) for ca, cd in other_legs if cd < 0]
                        neg_sum = sum(cd for _, cd in neg_legs)
                        if neg_legs and neg_sum > 0:
                            primary_cp_addr = max(neg_legs, key=lambda x: x[1])[0]
                            for ca, cd in neg_legs:
                                alloc = min(w_delta, neg_sum) * (cd / neg_sum)
                                cp_stats[ca]["tx_count"] += 1
                                cp_stats[ca]["recv_from_iota"] += alloc

                    cp_label: str | None = None
                    if primary_cp_addr:
                        known = known_addr_labels.get(primary_cp_addr)
                        cp_label = known[0] if known else f"{primary_cp_addr[:10]}...{primary_cp_addr[-4:]}"
                    elif is_add_stake or is_wd_stake or is_tl_stake:
                        cp_label = "IOTA Staking System"
                    elif is_tl_unlock:
                        cp_label = "TimeLock Contract"

                    wallet_digests_desc.append(
                        {
                            "date_utc": txr["day_utc"],
                            "digest": dig,
                            "delta_iota": compact_num(w_delta, 2),
                            "action_label": action_label,
                            "counterparty_label": cp_label,
                            "iotascan_url": f"https://iotascan.com/mainnet/tx/{dig}",
                        }
                    )

                for op_k in ops:
                    ops[op_k]["volume_iota"] = compact_num(ops[op_k]["volume_iota"], 2)

                top_cps: list[dict[str, Any]] = []
                for caddr, st in sorted(
                    cp_stats.items(),
                    key=lambda kv: kv[1]["sent_to_iota"] + kv[1]["recv_from_iota"],
                    reverse=True,
                )[:6]:
                    known = known_addr_labels.get(caddr)
                    sent_v = st["sent_to_iota"]
                    recv_v = st["recv_from_iota"]
                    top_cps.append(
                        {
                            "address": caddr,
                            "label": known[0] if known else f"{caddr[:10]}...{caddr[-4:]}",
                            "tx_count": int(st["tx_count"]),
                            "sent_to_iota": compact_num(sent_v, 2),
                            "recv_from_iota": compact_num(recv_v, 2),
                            "net_iota": compact_num(recv_v - sent_v, 2),
                            "iotascan_url": f"https://iotascan.com/mainnet/account/{caddr}",
                        }
                    )

                sig_txs = [t for t in wallet_digests_desc if abs(float(t["delta_iota"])) >= 1.0]
                recent_txs = (sig_txs if sig_txs else wallet_digests_desc)[:10]

                genesis_whale_dossiers_raw[waddr] = {
                    "inflow_30d_iota": compact_num(in_30, 2),
                    "outflow_30d_iota": compact_num(out_30, 2),
                    "delta_30d_iota": compact_num(d30_net, 2),
                    "inflow_180d_iota": compact_num(in_180, 2),
                    "outflow_180d_iota": compact_num(out_180, 2),
                    "delta_180d_iota": compact_num(d180_net, 2),
                    "inflow_360d_iota": compact_num(in_360, 2),
                    "outflow_360d_iota": compact_num(out_360, 2),
                    "delta_360d_iota": compact_num(d360_net, 2),
                    "partial_today_delta_iota": round(whale_partial_delta.get(waddr, 0.0), 4),
                    "daily_deltas_complete": dict(whale_daily_deltas.get(waddr) or {}),
                    "staking_timelock_ops_360d": ops,
                    "top_counterparties": top_cps,
                    "recent_txs": recent_txs,
                }

        # ------------------------------------------------------------------
        # Query 7 (Module 2): REAL Markets Deep Forensic Breakdown (30D Complete)
        # ------------------------------------------------------------------
        rm_all_13_pkgs = list(dict.fromkeys(rm1_pkgs + rm2_pkgs + pyth_lazer_pkgs))
        rm_pkg_meta: dict[str, dict[str, str]] = {}
        for eid_rm, inst_label in (
            ("real-markets-primary", "primary"),
            ("real-markets-secondary", "secondary"),
            ("pyth-lazer", "pyth_lazer"),
        ):
            ent_rm = entities_by_id.get(eid_rm) or {}
            for p_item in ent_rm.get("packages") or []:
                pa = normalize_addr(p_item.get("address"))
                if pa:
                    rm_pkg_meta[pa] = {
                        "entity_id": eid_rm,
                        "instance": inst_label,
                        "role": str(p_item.get("role") or "core"),
                    }

        rm_mc_sql = f"""
SELECT
    package,
    module,
    function,
    count() AS calls_30d,
    uniq(digest) AS approx_tx_30d
FROM iota.move_calls
WHERE toDate(timestamp) >= toDate('{cutoff_30d_start}')
  AND toDate(timestamp) < toDate('{server_today_utc}')
  AND package IN ({_sql_hex_list(rm_all_13_pkgs)})
GROUP BY package, module, function
ORDER BY approx_tx_30d DESC
"""
        rm_mc_rows = _exec("real_markets_forensics_move_calls", rm_mc_sql, size=500)

        rm_pkg_agg: dict[str, dict[str, Any]] = {}
        rm_fn_agg: dict[str, dict[str, Any]] = {}
        rm_role_calls: dict[str, dict[str, int]] = defaultdict(
            lambda: {"calls_30d": 0, "approx_tx_30d": 0}
        )
        for mr in rm_mc_rows:
            pkg_id = normalize_addr(mr.get("package"))
            mod = str(mr.get("module") or "")
            fn = str(mr.get("function") or "")
            calls_c = int(mr.get("calls_30d") or 0)
            tx_c = int(mr.get("approx_tx_30d") or 0)
            role = _classify_rm_function(mod, fn)
            fn_key = f"{mod}::{fn}"

            rm_role_calls[role]["calls_30d"] += calls_c
            rm_role_calls[role]["approx_tx_30d"] += tx_c

            pmeta = rm_pkg_meta.get(pkg_id) or {
                "entity_id": "real-markets",
                "instance": "unknown",
                "role": "package",
            }
            p_ent = rm_pkg_agg.setdefault(
                pkg_id,
                {
                    "package_id": pkg_id,
                    "entity_id": pmeta["entity_id"],
                    "instance": pmeta["instance"],
                    "role": pmeta["role"],
                    "calls_30d": 0,
                    "approx_tx_30d": 0,
                    "top_functions": [],
                    "iotascan_url": f"https://iotascan.com/mainnet/object/{pkg_id}",
                },
            )
            p_ent["calls_30d"] += calls_c
            p_ent["approx_tx_30d"] = max(p_ent["approx_tx_30d"], tx_c)
            if len(p_ent["top_functions"]) < 4:
                p_ent["top_functions"].append(fn_key)

            f_ent = rm_fn_agg.setdefault(
                fn_key,
                {
                    "function": fn_key,
                    "role": role,
                    "calls_30d": 0,
                    "approx_tx_30d": 0,
                },
            )
            f_ent["calls_30d"] += calls_c
            f_ent["approx_tx_30d"] += tx_c

        rm_by_package = sorted(
            rm_pkg_agg.values(), key=lambda x: (x["approx_tx_30d"], x["calls_30d"]), reverse=True
        )
        rm_by_function = sorted(
            rm_fn_agg.values(), key=lambda x: (x["approx_tx_30d"], x["calls_30d"]), reverse=True
        )[:20]

        rm_tx_sql = f"""
WITH rm AS (
    SELECT
        toDate(timestamp) AS day_utc,
        multiIf(
            hasAny(move_calls.package, [{_sql_hex_list(rm1_pkgs)}]), 'primary',
            hasAny(move_calls.package, [{_sql_hex_list(rm2_pkgs)}]), 'secondary',
            'pyth_lazer_only'
        ) AS instance,
        sender,
        gas_owner,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayExists((m, f) -> m = 'account' AND f IN ('trade', 'trade_v2'), move_calls.module, move_calls.function) AS is_trade,
        arrayExists((m, f) -> m = 'account' AND f IN ('liquidate', 'liquidate_v2'), move_calls.module, move_calls.function) AS is_liq,
        has(move_calls.function, 'deposit_v2') AS is_dep,
        has(move_calls.function, 'request_withdrawal') AS is_wd_req,
        has(move_calls.function, 'process_withdrawal') AS is_wd_proc,
        (
            arrayExists((m, f) -> m = 'account' AND f = 'new', move_calls.module, move_calls.function)
            AND NOT has(move_calls.function, 'request_withdrawal')
        ) AS is_acct_new,
        hasAny(move_calls.function, ['set_imr_v2', 'switch_to_isolated_v2', 'switch_to_cross_v2']) AS is_margin_cfg,
        (hasAny(move_calls.function, ['update_price_v2', 'update_prices', 'update_price', 'evaluate']) OR hasAny(move_calls.module, ['pyth_lazer', 'internal_source', 'mark_source', 'cross'])) AS is_oracle_upd,
        (has(move_calls.function, 'stage_funding') OR has(move_calls.function, 'crank')) AS is_funding_crk,
        hasAny(
            move_calls.function,
            [
                'set_sequencer_status',
                'realize_fee_override',
                'realize_fee_change',
                'migrate',
                'activate_creation_version',
                'new_vault',
                'create_fee_config',
                'set_metadata'
            ]
        ) AS is_admin
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2026-09-01')
      AND toDate(timestamp) < toDate('{server_today_utc}')
      AND hasAny(move_calls.package, [{_sql_hex_list(rm_all_13_pkgs)}])
)
SELECT
    toString(day_utc) AS day_utc,
    instance,
    sender,
    gas_owner,
    count() AS tx_count,
    round(sum(gas_iota), 4) AS gas_burned_iota,
    countIf(is_trade) AS trade_tx,
    countIf(is_liq) AS liq_tx,
    countIf(is_dep) AS deposit_tx,
    countIf(is_wd_req) AS withdraw_req_tx,
    countIf(is_wd_proc) AS withdraw_proc_tx,
    countIf(is_acct_new) AS account_create_tx,
    countIf(is_margin_cfg) AS margin_cfg_tx,
    countIf(is_oracle_upd) AS oracle_update_tx,
    countIf(is_funding_crk) AS funding_crank_tx,
    countIf(is_admin) AS admin_tx,
    countIf(
        NOT is_trade AND NOT is_liq AND NOT is_dep AND NOT is_wd_req
        AND NOT is_wd_proc AND NOT is_acct_new AND NOT is_margin_cfg AND NOT is_admin
    ) AS pure_crank_oracle_tx
FROM rm
GROUP BY day_utc, instance, sender, gas_owner
ORDER BY tx_count DESC
"""
        rm_tx_rows = _exec("real_markets_forensics_txs_all", rm_tx_sql, size=20000)

        known_rm_sequencers = {
            normalize_addr(a)
            for eid_rm in ("real-markets-primary", "real-markets-secondary")
            for a in ((entities_by_id.get(eid_rm) or {}).get("sequencers") or [])
            if a
        }
        known_rm_deployers = {
            normalize_addr(a)
            for eid_rm in ("real-markets-primary", "real-markets-secondary")
            for a in ((entities_by_id.get(eid_rm) or {}).get("deployers") or [])
            if a
        }

        # Aggregate ALL-time per-sender stats for consistent role classification + 30D per-sender for backwards compat
        rm_senders_all: dict[str, dict[str, Any]] = {}
        rm_senders_agg: dict[str, dict[str, Any]] = {}
        rm_gas_sponsors: set[str] = set()
        rm_tot_ptbs = rm_tot_trade = rm_tot_crank = rm_tot_liq = 0
        rm_tot_dep = rm_tot_wdr = rm_tot_wdp = rm_tot_acct = rm_tot_mcfg = rm_tot_adm = 0
        rm_tot_gas = 0.0
        rm_daily_map: dict[str, dict[str, Any]] = {}
        rm_clean_rows: list[dict[str, Any]] = []

        for rr in rm_tx_rows:
            d_str = str(rr.get("day_utc") or "")
            if not d_str or d_str >= server_today_utc:
                continue
            inst = str(rr.get("instance") or "primary")
            snd = normalize_addr(rr.get("sender"))
            g_own = normalize_addr(rr.get("gas_owner"))
            tx_c = int(rr.get("tx_count") or 0)
            gas_v = float(rr.get("gas_burned_iota") or 0.0)
            tr_c = int(rr.get("trade_tx") or 0)
            lq_c = int(rr.get("liq_tx") or 0)
            dp_c = int(rr.get("deposit_tx") or 0)
            wr_c = int(rr.get("withdraw_req_tx") or 0)
            wp_c = int(rr.get("withdraw_proc_tx") or 0)
            ac_c = int(rr.get("account_create_tx") or 0)
            mc_c = int(rr.get("margin_cfg_tx") or 0)
            ou_c = int(rr.get("oracle_update_tx") or 0)
            fc_c = int(rr.get("funding_crank_tx") or 0)
            ad_c = int(rr.get("admin_tx") or 0)
            ck_c = int(rr.get("pure_crank_oracle_tx") or 0)

            rm_clean_rows.append(
                {
                    "d": d_str,
                    "snd": snd,
                    "tx": tx_c,
                    "gas": gas_v,
                    "trade": tr_c,
                    "liq": lq_c,
                    "dep": dp_c,
                    "wdr": wr_c,
                    "crank": ck_c,
                }
            )

            sa_rec = rm_senders_all.setdefault(
                snd,
                {
                    "tx_all": 0,
                    "trade_tx": 0,
                    "deposit_tx": 0,
                    "withdraw_req_tx": 0,
                    "account_create_tx": 0,
                    "oracle_update_tx": 0,
                    "funding_crank_tx": 0,
                    "admin_tx": 0,
                    "pure_crank_oracle_tx": 0,
                },
            )
            sa_rec["tx_all"] += tx_c
            sa_rec["trade_tx"] += tr_c
            sa_rec["deposit_tx"] += dp_c
            sa_rec["withdraw_req_tx"] += wr_c
            sa_rec["account_create_tx"] += ac_c
            sa_rec["oracle_update_tx"] += ou_c
            sa_rec["funding_crank_tx"] += fc_c
            sa_rec["admin_tx"] += ad_c
            sa_rec["pure_crank_oracle_tx"] += ck_c

            d_rec = rm_daily_map.setdefault(
                d_str,
                {
                    "total_tx": 0,
                    "matched_trades_tx": 0,
                    "pure_crank_tx": 0,
                    "liquidations_tx": 0,
                    "user_deposit_withdraw_tx": 0,
                    "senders": set(),
                    "gas_burned_iota": 0.0,
                },
            )
            d_rec["total_tx"] += tx_c
            d_rec["matched_trades_tx"] += tr_c
            d_rec["pure_crank_tx"] += ck_c
            d_rec["liquidations_tx"] += lq_c
            d_rec["user_deposit_withdraw_tx"] += dp_c + wr_c
            d_rec["senders"].add(snd)
            d_rec["gas_burned_iota"] += gas_v

            if d_str >= cutoff_30d_start:
                if g_own:
                    rm_gas_sponsors.add(g_own)
                rm_tot_ptbs += tx_c
                rm_tot_gas += gas_v
                rm_tot_trade += tr_c
                rm_tot_crank += ck_c
                rm_tot_liq += lq_c
                rm_tot_dep += dp_c
                rm_tot_wdr += wr_c
                rm_tot_wdp += wp_c
                rm_tot_acct += ac_c
                rm_tot_mcfg += mc_c
                rm_tot_adm += ad_c

                s_rec = rm_senders_agg.setdefault(
                    snd,
                    {
                        "address": snd,
                        "instances": Counter(),
                        "tx_30d": 0,
                        "gas_burned_iota": 0.0,
                        "trade_tx": 0,
                        "liq_tx": 0,
                        "deposit_tx": 0,
                        "withdraw_req_tx": 0,
                        "withdraw_proc_tx": 0,
                        "account_create_tx": 0,
                        "margin_cfg_tx": 0,
                        "oracle_update_tx": 0,
                        "funding_crank_tx": 0,
                        "admin_tx": 0,
                        "pure_crank_oracle_tx": 0,
                        "days": set(),
                    },
                )
                s_rec["instances"][inst] += tx_c
                s_rec["tx_30d"] += tx_c
                s_rec["gas_burned_iota"] += gas_v
                s_rec["trade_tx"] += tr_c
                s_rec["liq_tx"] += lq_c
                s_rec["deposit_tx"] += dp_c
                s_rec["withdraw_req_tx"] += wr_c
                s_rec["withdraw_proc_tx"] += wp_c
                s_rec["account_create_tx"] += ac_c
                s_rec["margin_cfg_tx"] += mc_c
                s_rec["oracle_update_tx"] += ou_c
                s_rec["funding_crank_tx"] += fc_c
                s_rec["admin_tx"] += ad_c
                s_rec["pure_crank_oracle_tx"] += ck_c
                s_rec["days"].add(d_str)

        rm_sender_role: dict[str, str] = {}
        for snd, sa_rec in rm_senders_all.items():
            if snd in known_rm_sequencers or sa_rec["trade_tx"] > 0:
                s_role = "sequencer"
            elif snd in known_rm_deployers or (
                sa_rec["admin_tx"] > 0 and sa_rec["deposit_tx"] == 0 and sa_rec["withdraw_req_tx"] == 0
            ):
                s_role = "admin"
            elif (
                sa_rec["oracle_update_tx"] > 0
                and sa_rec["deposit_tx"] == 0
                and sa_rec["withdraw_req_tx"] == 0
                and sa_rec["account_create_tx"] == 0
                and sa_rec["oracle_update_tx"] >= sa_rec["funding_crank_tx"]
                and sa_rec["tx_all"] >= 10000
            ):
                s_role = "oracle_crank"
            elif (
                sa_rec["funding_crank_tx"] > 0
                and sa_rec["deposit_tx"] == 0
                and sa_rec["withdraw_req_tx"] == 0
                and sa_rec["account_create_tx"] == 0
                and sa_rec["tx_all"] >= 10000
            ):
                s_role = "funding_crank"
            elif (
                sa_rec["pure_crank_oracle_tx"] > 0
                and sa_rec["deposit_tx"] == 0
                and sa_rec["withdraw_req_tx"] == 0
                and sa_rec["account_create_tx"] == 0
            ):
                s_role = "keeper_bot"
            else:
                s_role = "human_trader"
            rm_sender_role[snd] = s_role

        rm_role_summary: dict[str, dict[str, int]] = defaultdict(lambda: {"wallets": 0, "tx_30d": 0})
        for snd, s_rec in rm_senders_agg.items():
            s_role = rm_sender_role.get(snd, "human_trader")
            rm_role_summary[s_role]["wallets"] += 1
            rm_role_summary[s_role]["tx_30d"] += s_rec["tx_30d"]

        human_trader_set_all = {a for a, r in rm_sender_role.items() if r == "human_trader"}
        human_trader_set_30d = {a for a in rm_senders_agg if rm_sender_role.get(a) == "human_trader"}
        bot_roles = ("sequencer", "oracle_crank", "funding_crank", "keeper_bot")
        bot_tx_total = sum(rm_role_summary[r]["tx_30d"] for r in bot_roles)
        bot_tx_share_pct = round((bot_tx_total / rm_tot_ptbs) * 100.0, 4) if rm_tot_ptbs > 0 else 0.0

        rm_top_senders: list[dict[str, Any]] = []
        for s_rec in sorted(rm_senders_agg.values(), key=lambda x: x["tx_30d"], reverse=True)[:15]:
            snd = s_rec["address"]
            dom_inst = s_rec["instances"].most_common(1)[0][0] if s_rec["instances"] else "primary"
            rm_top_senders.append(
                {
                    "address": snd,
                    "instance": dom_inst,
                    "role": rm_sender_role.get(snd, "human_trader"),
                    "tx_30d": int(s_rec["tx_30d"]),
                    "share_pct": round((s_rec["tx_30d"] / rm_tot_ptbs) * 100.0, 4)
                    if rm_tot_ptbs > 0
                    else 0.0,
                    "gas_burned_iota": compact_num(s_rec["gas_burned_iota"], 2),
                    "trade_tx": int(s_rec["trade_tx"]),
                    "deposit_tx": int(s_rec["deposit_tx"]),
                    "withdraw_req_tx": int(s_rec["withdraw_req_tx"]),
                    "active_days": len(s_rec["days"]),
                    "iotascan_url": f"https://iotascan.com/mainnet/account/{snd}",
                }
            )

        rm_first_day = min(rm_daily_map.keys()) if rm_daily_map else cutoff_30d_start
        rm_daily_all: list[dict[str, Any]] = []
        for d_str in _date_list_inclusive(rm_first_day, last_complete_day_utc):
            dr = rm_daily_map.get(d_str)
            if dr:
                act_humans = len(dr["senders"] & human_trader_set_all)
                rm_daily_all.append(
                    {
                        "d": d_str,
                        "total_tx": int(dr["total_tx"]),
                        "matched_trades_tx": int(dr["matched_trades_tx"]),
                        "pure_crank_tx": int(dr["pure_crank_tx"]),
                        "liquidations_tx": int(dr["liquidations_tx"]),
                        "user_deposit_withdraw_tx": int(dr["user_deposit_withdraw_tx"]),
                        "active_human_wallets": act_humans,
                        "gas_burned_iota": compact_num(dr["gas_burned_iota"], 2),
                    }
                )
            else:
                rm_daily_all.append(
                    {
                        "d": d_str,
                        "total_tx": 0,
                        "matched_trades_tx": 0,
                        "pure_crank_tx": 0,
                        "liquidations_tx": 0,
                        "user_deposit_withdraw_tx": 0,
                        "active_human_wallets": 0,
                        "gas_burned_iota": 0,
                    }
                )

        rm_daily_30d = [r for r in rm_daily_all if r["d"] >= cutoff_30d_start]

        def _build_rm_window_summary(start_ymd: str) -> dict[str, Any]:
            eff_start = max(start_ymd, rm_first_day)
            days_in_win = [r for r in rm_daily_all if r["d"] >= eff_start]
            w_ptbs = w_crank = w_trade = w_liq = w_udw = w_bot_tx = 0
            w_gas = 0.0
            w_humans: set[str] = set()
            for row in rm_clean_rows:
                if row["d"] < eff_start:
                    continue
                tx_v = row["tx"]
                w_ptbs += tx_v
                w_crank += row["crank"]
                w_trade += row["trade"]
                w_liq += row["liq"]
                w_udw += row["dep"] + row["wdr"]
                w_gas += row["gas"]
                role_s = rm_sender_role.get(row["snd"], "human_trader")
                if role_s == "human_trader":
                    w_humans.add(row["snd"])
                elif role_s in bot_roles:
                    w_bot_tx += tx_v
            return {
                "window_days": len(days_in_win),
                "date_range_utc": [days_in_win[0]["d"], days_in_win[-1]["d"]] if days_in_win else [],
                "total_ptbs": w_ptbs,
                "pure_crank_oracle_tx": w_crank,
                "matched_trades_tx": w_trade,
                "liquidations_tx": w_liq,
                "gas_burned_iota": compact_num(w_gas, 2),
                "human_trader_wallets": len(w_humans),
                "user_deposit_withdraw_tx": w_udw,
                "bot_tx_share_pct": round((w_bot_tx / w_ptbs) * 100.0, 4) if w_ptbs > 0 else 0.0,
            }

        rm_window_summaries = {
            "30d": _build_rm_window_summary(cutoff_30d_start),
            "90d": _build_rm_window_summary(cutoff_90d_start),
            "all": _build_rm_window_summary(rm_first_day),
        }

        real_markets_forensics = {
            "window_days": 30,
            "date_range_utc": [cutoff_30d_start, last_complete_day_utc],
            "complete_utc_days_only": True,
            "packages_tracked": len(rm_all_13_pkgs),
            "total_ptbs": rm_tot_ptbs,
            "gas_burned_iota": compact_num(rm_tot_gas, 2),
            "matched_trades_tx": rm_tot_trade,
            "pure_crank_oracle_tx": rm_tot_crank,
            "liquidations_tx": rm_tot_liq,
            "deposit_tx": rm_tot_dep,
            "withdraw_req_tx": rm_tot_wdr,
            "withdraw_proc_tx": rm_tot_wdp,
            "account_create_tx": rm_tot_acct,
            "margin_cfg_tx": rm_tot_mcfg,
            "admin_tx": rm_tot_adm,
            "unique_senders": len(rm_senders_agg),
            "unique_gas_sponsors": len(rm_gas_sponsors),
            "human_trader_wallets_30d": len(human_trader_set_30d),
            "bot_tx_share_pct": bot_tx_share_pct,
            "sender_role_summary": dict(rm_role_summary),
            "move_call_role_totals": dict(rm_role_calls),
            "top_senders": rm_top_senders,
            "by_package": rm_by_package,
            "by_function": rm_by_function,
            "daily_30d": rm_daily_30d,
            "daily_all": rm_daily_all,
            "window_summaries": rm_window_summaries,
        }

        # ------------------------------------------------------------------
        # Query 8 (Module 3): Whale Watcher & Full-Chain Holder Cohorts
        # ------------------------------------------------------------------
        ww_cex_addrs = [addr for _, addr in cex_rows_cfg]
        ww_daily_sql = f"""
WITH cex_w AS (
    {cex_union}
),
tx_legs AS (
    SELECT
        toDate(b.timestamp) AS day_utc,
        b.digest AS digest,
        sumIf(toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0) AS pos_iota,
        sumIf(-toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0) AS neg_iota,
        sumIf(toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0 AND cw.exchange_id != '') AS cex_in_iota,
        sumIf(-toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0 AND cw.exchange_id != '') AS cex_out_iota,
        sumIf(toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0 AND cw.exchange_id = '') AS non_cex_in_iota,
        sumIf(-toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0 AND cw.exchange_id = '') AS non_cex_out_iota,
        groupUniqArrayIf(cw.exchange_id, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0 AND cw.exchange_id != '') AS ex_in_arr,
        groupUniqArrayIf(cw.exchange_id, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0 AND cw.exchange_id != '') AS ex_out_arr
    FROM iota.balance_changes AS b
    LEFT JOIN cex_w AS cw ON b.owner_address = cw.addr
    WHERE toDate(b.timestamp) >= toDate('{GENESIS_DATE_UTC}')
      AND toDate(b.timestamp) < toDate('{server_today_utc}')
      AND b.coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
      AND abs(coalesce(b.amount_number, toInt256OrZero(b.amount))) >= 250000000000000
    GROUP BY day_utc, digest
),
classified AS (
    SELECT
        day_utc,
        multiIf(
            pos_iota = 0 OR neg_iota = 0, 'single_sided',
            cex_in_iota > 0 AND cex_out_iota > 0 AND hasAny(ex_in_arr, ex_out_arr), 'cex_internal_rebalance',
            cex_in_iota > 0 AND cex_out_iota > 0, 'cex_to_cex_cross',
            non_cex_out_iota > 0 AND cex_in_iota > 0, 'whale_to_cex',
            cex_out_iota > 0 AND non_cex_in_iota > 0, 'cex_to_whale',
            'whale_to_whale'
        ) AS flow_type,
        if(pos_iota = 0 OR neg_iota = 0, greatest(pos_iota, neg_iota), least(pos_iota, neg_iota)) AS vol_iota
    FROM tx_legs
)
SELECT
    toString(day_utc) AS day_utc,
    flow_type,
    count() AS tx_count,
    round(sum(vol_iota), 2) AS volume_iota
FROM classified
GROUP BY day_utc, flow_type
ORDER BY day_utc ASC, flow_type
"""
        ww_daily_rows = _exec("whale_watcher_daily_all", ww_daily_sql, size=10000)

        ww_by_day: dict[str, dict[str, Any]] = {}
        for wr in ww_daily_rows:
            d_str = str(wr.get("day_utc") or "")
            if d_str >= server_today_utc:
                continue
            ft = str(wr.get("flow_type") or "")
            tc = int(wr.get("tx_count") or 0)
            vol = float(wr.get("volume_iota") or 0.0)
            drec = ww_by_day.setdefault(
                d_str,
                {
                    "whale_to_cex_iota": 0.0,
                    "cex_to_whale_iota": 0.0,
                    "whale_to_whale_iota": 0.0,
                    "cex_to_cex_cross_iota": 0.0,
                    "whale_to_cex_tx": 0,
                    "cex_to_whale_tx": 0,
                    "whale_to_whale_tx": 0,
                    "cex_to_cex_cross_tx": 0,
                    "excluded_cex_internal_iota": 0.0,
                    "excluded_cex_internal_tx": 0,
                    "excluded_single_sided_iota": 0.0,
                    "excluded_single_sided_tx": 0,
                },
            )
            if ft == "whale_to_cex":
                drec["whale_to_cex_iota"] += vol
                drec["whale_to_cex_tx"] += tc
            elif ft == "cex_to_whale":
                drec["cex_to_whale_iota"] += vol
                drec["cex_to_whale_tx"] += tc
            elif ft == "whale_to_whale":
                drec["whale_to_whale_iota"] += vol
                drec["whale_to_whale_tx"] += tc
            elif ft == "cex_to_cex_cross":
                drec["cex_to_cex_cross_iota"] += vol
                drec["cex_to_cex_cross_tx"] += tc
            elif ft == "cex_internal_rebalance":
                drec["excluded_cex_internal_iota"] += vol
                drec["excluded_cex_internal_tx"] += tc
            elif ft == "single_sided":
                drec["excluded_single_sided_iota"] += vol
                drec["excluded_single_sided_tx"] += tc

        ww_daily_all_full: list[dict[str, Any]] = []
        for d_str in _date_list_inclusive(GENESIS_DATE_UTC, last_complete_day_utc):
            dr = ww_by_day.get(d_str)
            ww_daily_all_full.append(
                {
                    "d": d_str,
                    "whale_to_cex_iota": compact_num(dr["whale_to_cex_iota"], 2) if dr else 0,
                    "cex_to_whale_iota": compact_num(dr["cex_to_whale_iota"], 2) if dr else 0,
                    "whale_to_whale_iota": compact_num(dr["whale_to_whale_iota"], 2) if dr else 0,
                    "cex_to_cex_cross_iota": compact_num(dr["cex_to_cex_cross_iota"], 2) if dr else 0,
                    "whale_to_cex_tx": int(dr["whale_to_cex_tx"]) if dr else 0,
                    "cex_to_whale_tx": int(dr["cex_to_whale_tx"]) if dr else 0,
                    "whale_to_whale_tx": int(dr["whale_to_whale_tx"]) if dr else 0,
                    "cex_to_cex_cross_tx": int(dr["cex_to_cex_cross_tx"]) if dr else 0,
                    "excluded_cex_internal_iota": compact_num(dr["excluded_cex_internal_iota"], 2)
                    if dr
                    else 0,
                    "excluded_cex_internal_tx": int(dr["excluded_cex_internal_tx"]) if dr else 0,
                    "excluded_single_sided_iota": compact_num(dr["excluded_single_sided_iota"], 2)
                    if dr
                    else 0,
                    "excluded_single_sided_tx": int(dr["excluded_single_sided_tx"]) if dr else 0,
                }
            )
        ww_daily_180d = [r for r in ww_daily_all_full if r["d"] >= cutoff_180d_start]
        ww_daily_90d = [r for r in ww_daily_180d if r["d"] >= cutoff_90d_start]

        def _agg_ww_window(start_ymd: str) -> dict[str, Any]:
            sub = [r for r in ww_daily_all_full if r["d"] >= start_ymd]
            w2c = sum(float(r["whale_to_cex_iota"]) for r in sub)
            c2w = sum(float(r["cex_to_whale_iota"]) for r in sub)
            w2w = sum(float(r["whale_to_whale_iota"]) for r in sub)
            c2c = sum(float(r["cex_to_cex_cross_iota"]) for r in sub)
            ex_int = sum(float(r["excluded_cex_internal_iota"]) for r in sub)
            ex_ss = sum(float(r["excluded_single_sided_iota"]) for r in sub)
            net = w2c - c2w
            two_way = w2c + c2w
            if two_way <= 0 or abs(net) / two_way < 0.08:
                verdict = "MIXED_BALANCED"
            elif net > 0:
                verdict = "NET_DISTRIBUTING_TO_CEX"
            else:
                verdict = "NET_ACCUMULATING"
            return {
                "date_range_utc": [sub[0]["d"], sub[-1]["d"]] if sub else [],
                "whale_to_cex_iota": compact_num(w2c, 2),
                "whale_to_cex_tx": sum(int(r["whale_to_cex_tx"]) for r in sub),
                "cex_to_whale_iota": compact_num(c2w, 2),
                "cex_to_whale_tx": sum(int(r["cex_to_whale_tx"]) for r in sub),
                "whale_to_whale_iota": compact_num(w2w, 2),
                "whale_to_whale_tx": sum(int(r["whale_to_whale_tx"]) for r in sub),
                "cex_to_cex_cross_iota": compact_num(c2c, 2),
                "cex_to_cex_cross_tx": sum(int(r["cex_to_cex_cross_tx"]) for r in sub),
                "excluded_cex_internal_rebalance_iota": compact_num(ex_int, 2),
                "excluded_cex_internal_rebalance_tx": sum(
                    int(r["excluded_cex_internal_tx"]) for r in sub
                ),
                "excluded_single_sided_iota": compact_num(ex_ss, 2),
                "excluded_single_sided_tx": sum(int(r["excluded_single_sided_tx"]) for r in sub),
                "whale_to_cex_net_iota": compact_num(net, 2),
                "verdict": verdict,
            }

        ww_sum_30d = _agg_ww_window(cutoff_30d_start)
        ww_sum_90d = _agg_ww_window(cutoff_90d_start)
        ww_sum_180d = _agg_ww_window(cutoff_180d_start)
        ww_sum_all = _agg_ww_window(GENESIS_DATE_UTC)

        ww_top20_sql = f"""
WITH cex_w AS (
    {cex_union}
),
tx_legs AS (
    SELECT
        toDate(b.timestamp) AS day_utc,
        toString(max(b.timestamp)) AS ts_utc,
        b.digest AS digest,
        sumIf(toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0) AS pos_iota,
        sumIf(-toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0) AS neg_iota,
        sumIf(toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0 AND cw.exchange_id != '') AS cex_in_iota,
        sumIf(-toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0 AND cw.exchange_id != '') AS cex_out_iota,
        sumIf(toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0 AND cw.exchange_id = '') AS non_cex_in_iota,
        sumIf(-toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount))) / 1e9, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0 AND cw.exchange_id = '') AS non_cex_out_iota,
        groupUniqArrayIf(cw.exchange_id, coalesce(b.amount_number, toInt256OrZero(b.amount)) > 0 AND cw.exchange_id != '') AS ex_in_arr,
        groupUniqArrayIf(cw.exchange_id, coalesce(b.amount_number, toInt256OrZero(b.amount)) < 0 AND cw.exchange_id != '') AS ex_out_arr,
        argMax(b.owner_address, -toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount)))) AS from_address,
        argMax(b.owner_address, toFloat64(coalesce(b.amount_number, toInt256OrZero(b.amount)))) AS to_address
    FROM iota.balance_changes AS b
    LEFT JOIN cex_w AS cw ON b.owner_address = cw.addr
    WHERE toDate(b.timestamp) >= toDate('{cutoff_30d_start}')
      AND toDate(b.timestamp) < toDate('{server_today_utc}')
      AND b.coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
      AND abs(coalesce(b.amount_number, toInt256OrZero(b.amount))) >= 500000000000000
    GROUP BY day_utc, digest
)
SELECT
    toString(day_utc) AS day_utc,
    ts_utc,
    digest,
    from_address,
    to_address,
    multiIf(
        cex_in_iota > 0 AND cex_out_iota > 0, 'cex_to_cex_cross',
        non_cex_out_iota > 0 AND cex_in_iota > 0, 'whale_to_cex',
        cex_out_iota > 0 AND non_cex_in_iota > 0, 'cex_to_whale',
        'whale_to_whale'
    ) AS flow_type,
    round(least(pos_iota, neg_iota), 2) AS amount_iota
FROM tx_legs
WHERE pos_iota > 0 AND neg_iota > 0
  AND NOT (cex_in_iota > 0 AND cex_out_iota > 0 AND hasAny(ex_in_arr, ex_out_arr))
ORDER BY amount_iota DESC
LIMIT 20
"""
        ww_top20_rows = _exec("whale_watcher_top20_30d", ww_top20_sql, size=25)
        ww_top20: list[dict[str, Any]] = []
        for tr in ww_top20_rows:
            d_str = str(tr.get("day_utc") or "")
            if d_str >= server_today_utc:
                continue
            dig = str(tr.get("digest") or "")
            f_addr = normalize_addr(tr.get("from_address"))
            t_addr = normalize_addr(tr.get("to_address"))
            f_known = known_addr_labels.get(f_addr)
            t_known = known_addr_labels.get(t_addr)
            ww_top20.append(
                {
                    "date_utc": d_str,
                    "timestamp_utc": format_iso_utc(tr.get("ts_utc")),
                    "digest": dig,
                    "iotascan_tx_url": f"https://iotascan.com/mainnet/tx/{dig}",
                    "flow_type": str(tr.get("flow_type") or "whale_to_whale"),
                    "amount_iota": compact_num(tr.get("amount_iota"), 2),
                    "from_address": f_addr,
                    "from_label": f_known[0] if f_known else None,
                    "from_category": f_known[1] if f_known else "unlabeled",
                    "to_address": t_addr,
                    "to_label": t_known[0] if t_known else None,
                    "to_category": t_known[1] if t_known else "unlabeled",
                }
            )

        ww_cohorts_sql = f"""
WITH addr_bal AS (
    SELECT
        owner_address,
        owner_address IN ({_sql_hex_list(ww_cex_addrs)}) AS is_cex,
        greatest(0.0, sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9)) AS bal_now,
        greatest(0.0, sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, toDate(timestamp) < toDate('{cutoff_30d_start}'))) AS bal_30d,
        greatest(0.0, sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, toDate(timestamp) < toDate('{cutoff_90d_start}'))) AS bal_90d,
        max(toDate(timestamp) >= toDate('{cutoff_30d_start}')) AS active_30d
    FROM iota.balance_changes
    WHERE toDate(timestamp) < toDate('{server_today_utc}')
      AND coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
    GROUP BY owner_address
),
tiered AS (
    SELECT
        bal_now,
        bal_30d,
        bal_90d,
        active_30d,
        multiIf(is_cex, 'tracked_cex_clusters', bal_now >= 10000000, 'mega_whale_10m_plus', bal_now >= 1000000, 'whale_1m_10m', bal_now >= 100000, 'shark_100k_1m', bal_now >= 10000, 'dolphin_10k_100k', bal_now >= 1000, 'fish_1k_10k', bal_now > 0.0001, 'shrimp_lt_1k', 'empty') AS t_now,
        multiIf(is_cex, 'tracked_cex_clusters', bal_30d >= 10000000, 'mega_whale_10m_plus', bal_30d >= 1000000, 'whale_1m_10m', bal_30d >= 100000, 'shark_100k_1m', bal_30d >= 10000, 'dolphin_10k_100k', bal_30d >= 1000, 'fish_1k_10k', bal_30d > 0.0001, 'shrimp_lt_1k', 'empty') AS t_30d,
        multiIf(is_cex, 'tracked_cex_clusters', bal_90d >= 10000000, 'mega_whale_10m_plus', bal_90d >= 1000000, 'whale_1m_10m', bal_90d >= 100000, 'shark_100k_1m', bal_90d >= 10000, 'dolphin_10k_100k', bal_90d >= 1000, 'fish_1k_10k', bal_90d > 0.0001, 'shrimp_lt_1k', 'empty') AS t_90d,
        multiIf(is_cex, 'tracked_cex_clusters', greatest(bal_now, bal_30d, bal_90d) >= 10000000, 'mega_whale_10m_plus', greatest(bal_now, bal_30d, bal_90d) >= 1000000, 'whale_1m_10m', greatest(bal_now, bal_30d, bal_90d) >= 100000, 'shark_100k_1m', greatest(bal_now, bal_30d, bal_90d) >= 10000, 'dolphin_10k_100k', greatest(bal_now, bal_30d, bal_90d) >= 1000, 'fish_1k_10k', greatest(bal_now, bal_30d, bal_90d) > 0.0001, 'shrimp_lt_1k', 'empty') AS t_peak
    FROM addr_bal
)
SELECT
    'now' AS kind, t_now AS tier, count() AS wallets, countIf(active_30d = 1) AS active_30d, round(sum(bal_now), 2) AS supply_iota, 0.0 AS net_30d, 0.0 AS net_90d
FROM tiered WHERE t_now != 'empty' GROUP BY t_now
UNION ALL
SELECT
    '30d' AS kind, t_30d AS tier, count() AS wallets, 0 AS active_30d, round(sum(bal_30d), 2) AS supply_iota, 0.0 AS net_30d, 0.0 AS net_90d
FROM tiered WHERE t_30d != 'empty' GROUP BY t_30d
UNION ALL
SELECT
    '90d' AS kind, t_90d AS tier, count() AS wallets, 0 AS active_30d, round(sum(bal_90d), 2) AS supply_iota, 0.0 AS net_30d, 0.0 AS net_90d
FROM tiered WHERE t_90d != 'empty' GROUP BY t_90d
UNION ALL
SELECT
    'peak' AS kind, t_peak AS tier, count() AS wallets, countIf(active_30d = 1) AS active_30d, round(sum(bal_now), 2) AS supply_iota, round(sum(bal_now - bal_30d), 2) AS net_30d, round(sum(bal_now - bal_90d), 2) AS net_90d
FROM tiered WHERE t_peak != 'empty' GROUP BY t_peak
"""
        ww_cohort_rows = _exec("whale_watcher_holder_cohorts", ww_cohorts_sql, size=100)
        cohort_idx: dict[tuple[str, str], dict[str, Any]] = {}
        for cr in ww_cohort_rows:
            cohort_idx[(str(cr.get("kind") or ""), str(cr.get("tier") or ""))] = cr

        cohort_specs = (
            ("tracked_cex_clusters", "Tracked CEX & Clusters (U1–U5)"),
            ("mega_whale_10m_plus", "Mega Whales (≥ 10M IOTA)"),
            ("whale_1m_10m", "Whales (1M – 10M IOTA)"),
            ("shark_100k_1m", "Sharks (100K – 1M IOTA)"),
            ("dolphin_10k_100k", "Dolphins (10K – 100K IOTA)"),
            ("fish_1k_10k", "Fish (1K – 10K IOTA)"),
            ("shrimp_lt_1k", "Shrimp (< 1K IOTA)"),
        )
        holder_cohorts_list: list[dict[str, Any]] = []
        tot_wallets_now = 0
        tot_liq_supply_now = 0.0
        for tier_id, tier_label in cohort_specs:
            r_now = cohort_idx.get(("now", tier_id)) or {}
            r_30 = cohort_idx.get(("30d", tier_id)) or {}
            r_90 = cohort_idx.get(("90d", tier_id)) or {}
            r_pk = cohort_idx.get(("peak", tier_id)) or {}
            w_now = int(r_now.get("wallets") or 0)
            s_now = float(r_now.get("supply_iota") or 0.0)
            s_30 = float(r_30.get("supply_iota") or 0.0)
            s_90 = float(r_90.get("supply_iota") or 0.0)
            tot_wallets_now += w_now
            tot_liq_supply_now += s_now
            holder_cohorts_list.append(
                {
                    "tier": tier_id,
                    "label": tier_label,
                    "wallets_90d": int(r_90.get("wallets") or 0),
                    "wallets_30d": int(r_30.get("wallets") or 0),
                    "wallets_now": w_now,
                    "active_30d": int(r_now.get("active_30d") or 0),
                    "liquid_supply_now_iota": compact_num(s_now, 2),
                    "supply_shift_30d_iota": compact_num(s_now - s_30, 2),
                    "supply_shift_90d_iota": compact_num(s_now - s_90, 2),
                    "peak_net_30d_iota": compact_num(r_pk.get("net_30d"), 2),
                    "peak_net_90d_iota": compact_num(r_pk.get("net_90d"), 2),
                }
            )

        whale_watcher = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "complete_utc_days_only": True,
            "threshold_daily_iota": 250000,
            "threshold_top20_iota": 500000,
            "tracked_cex_cluster_wallets": len(ww_cex_addrs),
            "verdict_30d": ww_sum_30d["verdict"],
            "verdict_90d": ww_sum_90d["verdict"],
            "whale_to_cex_net_30d_iota": ww_sum_30d["whale_to_cex_net_iota"],
            "whale_to_cex_net_90d_iota": ww_sum_90d["whale_to_cex_net_iota"],
            "summary_30d": ww_sum_30d,
            "summary_90d": ww_sum_90d,
            "summary_180d": ww_sum_180d,
            "summary_all": ww_sum_all,
            "daily_90d": ww_daily_90d,
            "daily_180d": ww_daily_180d,
            "top_20_movements_30d": ww_top20,
            "holder_cohorts": {
                "as_of_complete_utc_day": last_complete_day_utc,
                "methodological_note": "liquid_iota_only_excludes_delegated_stakes_and_timelocks",
                "methodological_disclosure": (
                    "Full-chain Glassnode cohort matrix computed strictly over liquid native IOTA "
                    "balances in iota.balance_changes (complete UTC days only). Delegated validator "
                    "stakes and locked 0x2::timelock::TimeLock vesting objects are excluded from "
                    "liquid cohorts; peak_net_* groups wallets by their 90-day peak tier to avoid "
                    "tier-crossing survivorship bias."
                ),
                "total_funded_wallets_now": tot_wallets_now,
                "total_liquid_supply_iota": compact_num(tot_liq_supply_now, 2),
                "cohorts": holder_cohorts_list,
            },
        }

        # ------------------------------------------------------------------
        # Query 9 (Module 5A): Per-Package Mainnet Fee / Gas Burn Attribution
        # ------------------------------------------------------------------
        all_registered_pkgs_meta: dict[str, dict[str, Any]] = {}
        for ent in all_entities:
            if ent.get("entity_group") == "system":
                continue
            eid = str(ent["id"])
            for p_item in ent.get("packages") or []:
                pa = normalize_addr(p_item.get("address"))
                if pa:
                    all_registered_pkgs_meta[pa] = {
                        "entity_id": eid,
                        "entity_name": str(ent["name"]),
                        "entity_group": str(ent.get("entity_group") or ""),
                        "role": str(p_item.get("role") or "core"),
                        "version": p_item.get("version"),
                    }
        for we in deployer_watched_entities:
            we_id = str(we["id"])
            for dpkg in dynamic_pkgs_by_eid.get(we_id) or []:
                pa = normalize_addr(dpkg)
                if pa and pa not in all_registered_pkgs_meta:
                    all_registered_pkgs_meta[pa] = {
                        "entity_id": we_id,
                        "entity_name": str(we["name"]),
                        "entity_group": str(we.get("entity_group") or "real_world_project"),
                        "role": (
                            "dynamic_batch_package"
                            if we_id == "salus-platform"
                            else "deployer_discovered_package"
                        ),
                        "version": 1,
                    }

        reg_pkg_filter = (
            f"OR pkg IN ({_sql_hex_list(sorted(all_registered_pkgs_meta.keys()))})"
            if all_registered_pkgs_meta
            else ""
        )
        fee_pkg_sql = f"""
WITH tx_pkgs AS (
    SELECT
        toDate(timestamp) AS day_utc,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayFilter(
            p -> p NOT IN (
                '0x0000000000000000000000000000000000000000000000000000000000000001',
                '0x0000000000000000000000000000000000000000000000000000000000000002',
                '0x0000000000000000000000000000000000000000000000000000000000000003',
                '0x1', '0x2', '0x3'
            ),
            arrayDistinct(move_calls.package)
        ) AS app_pkgs
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{GENESIS_DATE_UTC}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
),
expanded AS (
    SELECT
        day_utc,
        gas_iota,
        arrayJoin(if(empty(app_pkgs), ['__native_core_0x1_0x2_0x3__'], app_pkgs)) AS pkg
    FROM tx_pkgs
),
agg AS (
    SELECT
        pkg,
        count() AS tx_all,
        countIf(day_utc >= toDate('{cutoff_180d_start}')) AS tx_180d,
        countIf(day_utc >= toDate('{cutoff_90d_start}')) AS tx_90d,
        countIf(day_utc >= toDate('{cutoff_30d_start}')) AS tx_30d,
        round(sum(gas_iota), 4) AS gas_all_iota,
        round(sumIf(gas_iota, day_utc >= toDate('{cutoff_180d_start}')), 4) AS gas_180d_iota,
        round(sumIf(gas_iota, day_utc >= toDate('{cutoff_90d_start}')), 4) AS gas_90d_iota,
        round(sumIf(gas_iota, day_utc >= toDate('{cutoff_30d_start}')), 4) AS gas_30d_iota
    FROM expanded
    GROUP BY pkg
),
ranked AS (
    SELECT *, row_number() OVER (ORDER BY gas_all_iota DESC, tx_all DESC) AS rn
    FROM agg
)
SELECT
    pkg,
    tx_30d, tx_90d, tx_180d, tx_all,
    gas_30d_iota, gas_90d_iota, gas_180d_iota, gas_all_iota,
    rn
FROM ranked
WHERE rn <= 65
   OR pkg = '__native_core_0x1_0x2_0x3__'
   {reg_pkg_filter}
ORDER BY gas_all_iota DESC
"""
        fee_pkg_rows = _exec("fee_attribution_by_package", fee_pkg_sql, size=500)

        mainnet_gas = {
            w: float((activity_windows.get(w) or {}).get("total_gas_burned_iota") or 0.0)
            for w in ("30d", "90d", "180d", "all")
        }

        def _pct(val: float, denom: float) -> float:
            return round((val / denom) * 100.0, 4) if denom > 0 else 0.0

        fee_pkg_by_addr: dict[str, dict[str, Any]] = {}
        fee_by_package_top60: list[dict[str, Any]] = []
        seen_native_in_top = False

        for fr in fee_pkg_rows:
            raw_pkg = str(fr.get("pkg") or "").strip()
            if not raw_pkg:
                continue
            is_native = raw_pkg == "__native_core_0x1_0x2_0x3__"
            pkg_id = raw_pkg if is_native else normalize_addr(raw_pkg)
            pmeta = all_registered_pkgs_meta.get(pkg_id) or {}
            eid_p = "native-core" if is_native else pmeta.get("entity_id")
            ename_p = (
                "Native Transfers, Staking & Core 0x1/0x2/0x3"
                if is_native
                else pmeta.get("entity_name")
            )
            role_p = "native_core" if is_native else pmeta.get("role")

            co_note: str | None = None
            if eid_p == "pyth-lazer":
                co_note = "Co-invoked inside REAL Markets PTBs (shared PTB gas)."
            elif eid_p in ("real-markets-primary", "real-markets-secondary") and role_p and role_p.startswith("companion_"):
                co_note = "Co-invoked alongside REAL Markets core exchange package in the same PTB."
            elif eid_p in ("iota-notarization", "iota-identity", "iota-hierarchies", "iota-audit-trails"):
                co_note = "Shared IOTA Foundation framework rail (includes verified tenant project calls)."

            g30 = float(fr.get("gas_30d_iota") or 0.0)
            g90 = float(fr.get("gas_90d_iota") or 0.0)
            g180 = float(fr.get("gas_180d_iota") or 0.0)
            gall = float(fr.get("gas_all_iota") or 0.0)
            rec = {
                "package_id": pkg_id,
                "entity_id": eid_p,
                "entity_name": ename_p,
                "role": role_p,
                "co_invocation_note": co_note,
                "iotascan_url": None
                if is_native
                else f"https://iotascan.com/mainnet/object/{pkg_id}",
                "tx_30d": int(fr.get("tx_30d") or 0),
                "tx_90d": int(fr.get("tx_90d") or 0),
                "tx_180d": int(fr.get("tx_180d") or 0),
                "tx_all": int(fr.get("tx_all") or 0),
                "gas_30d_iota": compact_num(g30, 4),
                "gas_90d_iota": compact_num(g90, 4),
                "gas_180d_iota": compact_num(g180, 4),
                "gas_all_iota": compact_num(gall, 4),
                "pct_30d": _pct(g30, mainnet_gas["30d"]),
                "pct_90d": _pct(g90, mainnet_gas["90d"]),
                "pct_180d": _pct(g180, mainnet_gas["180d"]),
                "pct_all": _pct(gall, mainnet_gas["all"]),
            }
            fee_pkg_by_addr[pkg_id] = rec
            if len(fee_by_package_top60) < 60:
                fee_by_package_top60.append(rec)
                if is_native:
                    seen_native_in_top = True
            elif is_native and not seen_native_in_top:
                fee_by_package_top60.append(rec)
                seen_native_in_top = True

        # Build by_project fee attribution from entity_attribution + daily_activity_all
        fee_by_project: list[dict[str, Any]] = []
        for gname in ("hft_fee_paying", "real_world_project", "iota_framework", "defi_bridge_infra"):
            for ent_row in groups_out[gname]:
                if ent_row.get("tx_all") is None:
                    continue
                eid = str(ent_row["id"])
                g30 = float(ent_row.get("gas_burned_30d_iota") or 0.0)
                g90 = float(ent_row.get("gas_burned_90d_iota") or 0.0)
                g180 = float(ent_row.get("gas_burned_180d_iota") or 0.0)
                gall = float(ent_row.get("gas_burned_all_iota") or 0.0)
                p_note: str | None = None
                if eid == "pyth-lazer":
                    p_note = "Co-invoked inside REAL Markets PTBs; shares PTB gas with REAL Markets."
                elif gname == "iota_framework":
                    p_note = "Full framework rail gas (includes verified shared-rail tenant calls)."
                fee_by_project.append(
                    {
                        "id": eid,
                        "name": str(ent_row["name"]),
                        "entity_group": gname,
                        "co_invocation_note": p_note,
                        "tx_30d": int(ent_row.get("tx_30d") or 0),
                        "tx_90d": int(ent_row.get("tx_90d") or 0),
                        "tx_180d": int(ent_row.get("tx_180d") or 0),
                        "tx_all": int(ent_row.get("tx_all") or 0),
                        "gas_30d_iota": compact_num(g30, 4),
                        "gas_90d_iota": compact_num(g90, 4),
                        "gas_180d_iota": compact_num(g180, 4),
                        "gas_all_iota": compact_num(gall, 4),
                        "pct_30d": _pct(g30, mainnet_gas["30d"]),
                        "pct_90d": _pct(g90, mainnet_gas["90d"]),
                        "pct_180d": _pct(g180, mainnet_gas["180d"]),
                        "pct_all": _pct(gall, mainnet_gas["all"]),
                    }
                )
        fee_by_project.sort(key=lambda r: (float(r["gas_all_iota"]), r["tx_all"]), reverse=True)

        fee_attribution = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "mainnet_gas_burned_iota": {k: compact_num(v, 2) for k, v in mainnet_gas.items()},
            "methodology_note": (
                "Per-project totals are deduplicated per entity across all packages and shared rails "
                "(Pyth Lazer overlaps with REAL Markets PTBs when co-invoked). Per-package totals "
                "attribute PTB computation gas to each distinct non-core package touched; PTBs "
                "touching only core 0x1/0x2/0x3 or native coin transfers map to __native_core_0x1_0x2_0x3__."
            ),
            "by_project": fee_by_project,
            "by_package": fee_by_package_top60,
        }

        # ------------------------------------------------------------------
        # Query 10 (Module 5B): Top 5 Active Sender Wallets per RW Project & Framework
        # ------------------------------------------------------------------
        rw_fw_ded_cases: list[str] = []
        rw_fw_flat_pkgs: list[str] = []
        for ent in all_entities:
            if (
                ent.get("entity_group") not in ("real_world_project", "iota_framework")
                or ent.get("status") not in LIVE_ENTITY_STATUSES
            ):
                continue
            eid = str(ent["id"])
            plist = _ent_all_pkgs(eid)
            if plist:
                rw_fw_flat_pkgs.extend(plist)
                rw_fw_ded_cases.append(f"mc.package IN ({_sql_hex_list(plist)}), '{eid}'")

        rw_sr_entities = [
            e
            for e in shared_rail_entities
            if e.get("entity_group") == "real_world_project"
        ]
        rw_sr_senders = list(
            dict.fromkeys(
                normalize_addr(s)
                for e in rw_sr_entities
                for s in (e.get("shared_rail_senders") or [])
                if s
            )
        )
        rw_sr_sponsors = list(
            dict.fromkeys(
                normalize_addr(s)
                for e in rw_sr_entities
                for s in (e.get("shared_rail_sponsors") or [])
                if s
            )
        )
        rw_sr_cases: list[str] = []
        for sr_ent in rw_sr_entities:
            sr_eid = str(sr_ent["id"])
            ded_p = _entity_pkgs(entities_by_id, sr_eid)
            pred = _shared_rail_predicate_sql(
                sr_ent, pkg_col="move_calls.package", exclude_dedicated_pkgs=ded_p or None
            )
            if pred:
                rw_sr_cases.append(f"{pred}, '{sr_eid}'")

        top_senders_by_eid: dict[str, list[dict[str, Any]]] = defaultdict(list)
        uniq_senders_all_by_eid: dict[str, int] = {}
        uniq_senders_90d_by_eid: dict[str, int] = {}

        if rw_fw_ded_cases and rw_fw_flat_pkgs:
            sr_union_part = ""
            if rw_sr_cases and (rw_sr_senders or rw_sr_sponsors):
                sr_cand_parts = []
                if rw_sr_senders:
                    sr_cand_parts.append(f"sender IN ({_sql_hex_list(rw_sr_senders)})")
                if rw_sr_sponsors:
                    sr_cand_parts.append(f"gas_owner IN ({_sql_hex_list(rw_sr_sponsors)})")
                sr_union_part = f"""
    UNION ALL
    SELECT
        entity_id,
        sender,
        day_utc,
        is_sponsored_tx,
        gas_iota
    FROM (
        SELECT
            multiIf({", ".join(rw_sr_cases)}, 'other') AS entity_id,
            sender,
            toDate(timestamp) AS day_utc,
            is_sponsored_tx,
            gas_used_computation_cost / 1e9 AS gas_iota
        FROM iota.transactions
        WHERE is_system_tx = 0
          AND toDate(timestamp) < toDate('{server_today_utc}')
          AND ({" OR ".join(sr_cand_parts)})
    )
    WHERE entity_id != 'other'
"""
            top_senders_sql = f"""
WITH ded_raw AS (
    SELECT
        multiIf({", ".join(rw_fw_ded_cases)}, 'other') AS entity_id,
        mc.digest AS digest
    FROM iota.move_calls AS mc
    WHERE toDate(mc.timestamp) < toDate('{server_today_utc}')
      AND mc.package IN ({_sql_hex_list(list(dict.fromkeys(rw_fw_flat_pkgs)))})
    GROUP BY entity_id, digest
),
ded_tx AS (
    SELECT
        d.entity_id AS entity_id,
        t.sender AS sender,
        toDate(t.timestamp) AS day_utc,
        t.is_sponsored_tx AS is_sponsored_tx,
        t.gas_used_computation_cost / 1e9 AS gas_iota
    FROM ded_raw AS d
    INNER JOIN (
        SELECT digest, sender, timestamp, is_sponsored_tx, gas_used_computation_cost
        FROM iota.transactions
        WHERE is_system_tx = 0
          AND toDate(timestamp) < toDate('{server_today_utc}')
          AND digest IN (SELECT DISTINCT digest FROM ded_raw)
    ) AS t ON d.digest = t.digest
    WHERE d.entity_id != 'other'
),
salus_dep_tx AS (
    SELECT
        'salus-platform' AS entity_id,
        sender,
        toDate(timestamp) AS day_utc,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS gas_iota
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) < toDate('{server_today_utc}')
      AND sender IN ({_sql_hex_list(salus_deployers)})
      AND NOT hasAny(move_calls.package, [{_sql_hex_list(salus_all_pkgs)}])
),
all_ent_tx AS (
    SELECT * FROM ded_tx
    UNION ALL SELECT * FROM salus_dep_tx
    {sr_union_part}
),
per_sender AS (
    SELECT
        entity_id,
        sender,
        count() AS tx_all,
        countIf(day_utc >= toDate('{cutoff_90d_start}')) AS tx_90d,
        round(sum(gas_iota), 4) AS gas_all_iota,
        countIf(is_sponsored_tx = 1) AS spon_all
    FROM all_ent_tx
    GROUP BY entity_id, sender
),
ranked AS (
    SELECT
        entity_id,
        sender,
        tx_all,
        tx_90d,
        gas_all_iota,
        spon_all,
        row_number() OVER (PARTITION BY entity_id ORDER BY tx_all DESC, sender ASC) AS rn,
        count() OVER (PARTITION BY entity_id) AS unique_senders_all,
        countIf(tx_90d > 0) OVER (PARTITION BY entity_id) AS unique_senders_90d,
        sum(tx_all) OVER (PARTITION BY entity_id) AS ent_tot_all,
        sum(tx_90d) OVER (PARTITION BY entity_id) AS ent_tot_90d
    FROM per_sender
)
SELECT
    entity_id,
    sender,
    tx_all,
    tx_90d,
    gas_all_iota,
    spon_all,
    unique_senders_all,
    unique_senders_90d,
    ent_tot_all,
    ent_tot_90d
FROM ranked
WHERE rn <= 5
ORDER BY entity_id ASC, rn ASC
"""
            for tsr in _exec("entity_top_senders", top_senders_sql, size=500):
                eid = str(tsr.get("entity_id") or "")
                snd = normalize_addr(tsr.get("sender"))
                if not eid or not snd:
                    continue
                tx_a = int(tsr.get("tx_all") or 0)
                tx_9 = int(tsr.get("tx_90d") or 0)
                spon_a = int(tsr.get("spon_all") or 0)
                tot_a = int(tsr.get("ent_tot_all") or 0)
                tot_9 = int(tsr.get("ent_tot_90d") or 0)
                uniq_senders_all_by_eid[eid] = int(tsr.get("unique_senders_all") or 0)
                uniq_senders_90d_by_eid[eid] = int(tsr.get("unique_senders_90d") or 0)
                top_senders_by_eid[eid].append(
                    {
                        "address": snd,
                        "tx_all": tx_a,
                        "tx_90d": tx_9,
                        "share_all_pct": round((tx_a / tot_a) * 100.0, 2) if tot_a > 0 else 0.0,
                        "share_90d_pct": round((tx_9 / tot_9) * 100.0, 2) if tot_9 > 0 else 0.0,
                        "gas_all_iota": compact_num(tsr.get("gas_all_iota"), 4),
                        "sponsored_all_pct": round((spon_a / tx_a) * 100.0, 2) if tx_a > 0 else 0.0,
                        "iotascan_url": f"https://iotascan.com/mainnet/account/{snd}",
                    }
                )

        # Attach package_breakdown (dedicated + shared-rail frameworks) & top_senders onto entity_attribution
        fw_display_labels = {
            "iota-notarization": "IOTA Notarization (Shared Rail)",
            "iota-identity": "IOTA Identity (Shared Rail)",
            "iota-hierarchies": "IOTA Hierarchies (Shared Rail)",
            "iota-audit-trails": "IOTA Audit Trails (Shared Rail)",
        }
        for gname, ent_rows in groups_out.items():
            for ent_row in ent_rows:
                eid = str(ent_row["id"])
                if ent_row.get("tx_all") is None:
                    continue
                ent_def = entities_by_id.get(eid) or {}
                pkg_breakdown: list[dict[str, Any]] = []

                if eid == "salus-platform":
                    salus_static_meta = {
                        normalize_addr(p.get("address")): p
                        for p in (ent_def.get("packages") or [])
                        if p.get("address")
                    }
                    salus_pkg_rows = []
                    for pa in salus_all_pkgs:
                        np = normalize_addr(pa)
                        pr = fee_pkg_by_addr.get(np)
                        if pr and pr["tx_all"] > 0:
                            smeta = salus_static_meta.get(np) or {}
                            srole = str(smeta.get("role") or "dynamic_batch_package")
                            sver = smeta.get("version") or 1
                            slabel = (
                                "Salus v2 DWR NFT (Gas-Sponsored)"
                                if srole == "v2_dwr_nft_sponsored"
                                else f"Salus Batch ({np[:10]}...)"
                            )
                            salus_pkg_rows.append(
                                {
                                    "kind": "dedicated",
                                    "package_id": np,
                                    "label": slabel,
                                    "role": srole,
                                    "version": sver,
                                    "iotascan_url": f"https://iotascan.com/mainnet/object/{np}",
                                    "tx_30d": pr["tx_30d"],
                                    "tx_90d": pr["tx_90d"],
                                    "tx_180d": pr["tx_180d"],
                                    "tx_all": pr["tx_all"],
                                    "gas_30d_iota": pr["gas_30d_iota"],
                                    "gas_90d_iota": pr["gas_90d_iota"],
                                    "gas_180d_iota": pr["gas_180d_iota"],
                                    "gas_all_iota": pr["gas_all_iota"],
                                }
                            )
                    salus_pkg_rows.sort(key=lambda x: x["tx_all"], reverse=True)
                    if len(salus_pkg_rows) > 10:
                        rem = salus_pkg_rows[10:]
                        pkg_breakdown.extend(salus_pkg_rows[:10])
                        pkg_breakdown.append(
                            {
                                "kind": "dedicated_summary",
                                "package_id": None,
                                "label": f"Other {len(rem)} Salus Dynamic Batch Packages",
                                "role": "dynamic_batch_summary",
                                "version": None,
                                "iotascan_url": None,
                                "tx_30d": sum(r["tx_30d"] for r in rem),
                                "tx_90d": sum(r["tx_90d"] for r in rem),
                                "tx_180d": sum(r["tx_180d"] for r in rem),
                                "tx_all": sum(r["tx_all"] for r in rem),
                                "gas_30d_iota": compact_num(sum(float(r["gas_30d_iota"]) for r in rem), 4),
                                "gas_90d_iota": compact_num(sum(float(r["gas_90d_iota"]) for r in rem), 4),
                                "gas_180d_iota": compact_num(sum(float(r["gas_180d_iota"]) for r in rem), 4),
                                "gas_all_iota": compact_num(sum(float(r["gas_all_iota"]) for r in rem), 4),
                            }
                        )
                    else:
                        pkg_breakdown.extend(salus_pkg_rows)
                else:
                    for p_item in ent_def.get("packages") or []:
                        pa = normalize_addr(p_item.get("address"))
                        pr = fee_pkg_by_addr.get(pa)
                        if not pr:
                            continue
                        pkg_breakdown.append(
                            {
                                "kind": "dedicated",
                                "package_id": pa,
                                "label": str(p_item.get("role") or f"v{p_item.get('version', 1)}"),
                                "role": str(p_item.get("role") or "core"),
                                "version": p_item.get("version"),
                                "iotascan_url": f"https://iotascan.com/mainnet/object/{pa}",
                                "tx_30d": pr["tx_30d"],
                                "tx_90d": pr["tx_90d"],
                                "tx_180d": pr["tx_180d"],
                                "tx_all": pr["tx_all"],
                                "gas_30d_iota": pr["gas_30d_iota"],
                                "gas_90d_iota": pr["gas_90d_iota"],
                                "gas_180d_iota": pr["gas_180d_iota"],
                                "gas_all_iota": pr["gas_all_iota"],
                            }
                        )

                # Shared-rail frameworks used by this entity
                fw_tx_maps = shared_rail_fw_daily_tx.get(eid) or {}
                fw_gas_maps = shared_rail_fw_daily_gas.get(eid) or {}
                for fw_id in (
                    "iota-notarization",
                    "iota-identity",
                    "iota-hierarchies",
                    "iota-audit-trails",
                ):
                    f_tmap = fw_tx_maps.get(fw_id) or {}
                    f_gmap = fw_gas_maps.get(fw_id) or {}
                    if not f_tmap:
                        continue
                    ftx_all = sum(f_tmap.values())
                    if ftx_all <= 0:
                        continue
                    pkg_breakdown.append(
                        {
                            "kind": "shared_rail",
                            "framework_id": fw_id,
                            "package_id": (_entity_pkgs(entities_by_id, fw_id) or [None])[0],
                            "label": fw_display_labels[fw_id],
                            "role": "shared_rail_framework",
                            "version": None,
                            "iotascan_url": None,
                            "tx_30d": sum(v for d, v in f_tmap.items() if d >= cutoff_30d_start),
                            "tx_90d": sum(v for d, v in f_tmap.items() if d >= cutoff_90d_start),
                            "tx_180d": sum(v for d, v in f_tmap.items() if d >= cutoff_180d_start),
                            "tx_all": ftx_all,
                            "gas_30d_iota": compact_num(
                                sum(v for d, v in f_gmap.items() if d >= cutoff_30d_start), 4
                            ),
                            "gas_90d_iota": compact_num(
                                sum(v for d, v in f_gmap.items() if d >= cutoff_90d_start), 4
                            ),
                            "gas_180d_iota": compact_num(
                                sum(v for d, v in f_gmap.items() if d >= cutoff_180d_start), 4
                            ),
                            "gas_all_iota": compact_num(sum(f_gmap.values()), 4),
                        }
                    )

                pkg_breakdown.sort(key=lambda x: (x["tx_all"], float(x["gas_all_iota"])), reverse=True)
                ent_row["package_breakdown"] = pkg_breakdown

                if gname in ("real_world_project", "iota_framework"):
                    ent_row["unique_senders_all"] = uniq_senders_all_by_eid.get(eid, 0)
                    ent_row["unique_senders_90d"] = uniq_senders_90d_by_eid.get(eid, 0)
                    ent_row["top_senders"] = top_senders_by_eid.get(eid, [])

        # Per-Day 5-Framework Breakdown (180 complete UTC days aligned 1:1 with daily_series_dates_180d, 0 extra SU!)
        daily_framework_breakdown_180d: dict[str, dict[str, int]] = {}
        fw_notar_map = entity_daily_tx.get("iota-notarization") or {}
        fw_ident_map = entity_daily_tx.get("iota-identity") or {}
        fw_wot_map = entity_daily_tx.get("wot-id") or {}
        fw_audit_map = entity_daily_tx.get("iota-audit-trails") or {}
        fw_hier_map = entity_daily_tx.get("iota-hierarchies") or {}
        for d_str in daily_series_dates_180d:
            daily_framework_breakdown_180d[d_str] = {
                "notarization": int(fw_notar_map.get(d_str, 0)),
                "identity": int(fw_ident_map.get(d_str, 0)),
                "wot_id": int(fw_wot_map.get(d_str, 0)),
                "audit_trails": int(fw_audit_map.get(d_str, 0)),
                "hierarchies": int(fw_hier_map.get(d_str, 0)),
            }

        # ------------------------------------------------------------------
        # Query 6: Trending Unattributed Move Packages Radar (Top 15 / 30d)
        # ------------------------------------------------------------------
        excluded_radar_pkgs: set[str] = {
            "0x1",
            "0x2",
            "0x3",
            "0x0000000000000000000000000000000000000000000000000000000000000001",
            "0x0000000000000000000000000000000000000000000000000000000000000002",
            "0x0000000000000000000000000000000000000000000000000000000000000003",
        }
        for ent in all_entities:
            for pkg in ent.get("packages") or []:
                paddr = str(pkg.get("address") or "").strip().lower()
                if paddr:
                    excluded_radar_pkgs.add(paddr)
        for dyn_pkgs in dynamic_pkgs_by_eid.values():
            for dpkg in dyn_pkgs:
                if dpkg:
                    excluded_radar_pkgs.add(dpkg.strip().lower())

        radar_sql = f"""
WITH top_pkgs AS (
    SELECT
        package AS package_id,
        uniqExact(digest) AS tx_30d,
        uniqExactIf(digest, toDate(timestamp) >= toDate('{cutoff_7d_start}')) AS tx_7d,
        topK(5)(module) AS top_modules,
        topK(5)(concat(module, '::', function)) AS top_functions,
        toString(max(timestamp)) AS last_seen_utc
    FROM iota.move_calls
    WHERE toDate(timestamp) >= toDate('{cutoff_30d_start}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
      AND package NOT IN ({_sql_hex_list(sorted(excluded_radar_pkgs))})
    GROUP BY package_id
    ORDER BY tx_30d DESC
    LIMIT 15
),
pkg_digests AS (
    SELECT DISTINCT mc.package AS package_id, mc.digest AS digest
    FROM iota.move_calls AS mc
    WHERE toDate(mc.timestamp) >= toDate('{cutoff_30d_start}')
      AND toDate(mc.timestamp) < toDate('{server_today_utc}')
      AND mc.package IN (SELECT package_id FROM top_pkgs)
),
tx_senders AS (
    SELECT digest, sender
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{cutoff_30d_start}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
      AND digest IN (SELECT DISTINCT digest FROM pkg_digests)
),
sender_agg AS (
    SELECT d.package_id AS package_id, uniqExact(t.sender) AS unique_senders_30d
    FROM pkg_digests AS d
    LEFT JOIN tx_senders AS t ON d.digest = t.digest
    GROUP BY d.package_id
),
first_seen AS (
    SELECT package AS package_id, toString(min(timestamp)) AS first_seen_utc
    FROM iota.move_calls
    WHERE package IN (SELECT package_id FROM top_pkgs)
    GROUP BY package_id
)
SELECT
    p.package_id AS package_id,
    p.tx_7d AS tx_7d,
    p.tx_30d AS tx_30d,
    coalesce(s.unique_senders_30d, 0) AS unique_senders_30d,
    p.top_modules AS top_modules,
    p.top_functions AS top_functions,
    f.first_seen_utc AS first_seen_utc,
    p.last_seen_utc AS last_seen_utc
FROM top_pkgs AS p
LEFT JOIN sender_agg AS s ON p.package_id = s.package_id
LEFT JOIN first_seen AS f ON p.package_id = f.package_id
ORDER BY p.tx_30d DESC
"""
        radar_raw_rows = _exec("trending_unlabeled_packages_30d", radar_sql, size=25)
        # Forensic profile labels (Sentio probe 2026-12-14): module/function profile +
        # publish deployer per package. Honest "unverified" where no public name is proven.
        radar_profiles: dict[str, dict[str, str]] = {
            "0x1b33a3cf7eb5dde04ed7ae571db1763006811ff6b7bb35b3d1c780de153af9dd": {
                "profile_note": "anchor flash-borrow loop (borrow_assets/return_assets_from_borrow/transition) · single bot wallet 99.9% of 30d TX · decayed since 2025 peak, halted 2026-12 · name unverified",
                "deployer": "0x8779ca52589fd6f4ca1776b63b200a7b8f9fd71f2c4d386a987dfdb24569fc5e",
            },
            "0x65034c5392fbc59cc5b6d20a4e5980a0dc4cd65fe6c5762d8f5b4fe0c9e2cd31": {
                "profile_note": "IOTA Punks NFT collection 15,555 (mint_by_relayer/new_traits) · L1 bridge mint wave 2026-12-02..05 · iotapunks.com",
                "deployer": "0x8bfa0f4ba8ab9b2849e8fb99bcd4d43b9fdab2cf84f20e5d7a117ad74ab165ea",
            },
            "0xb62002179b008534f36eac97075f8822dd47bf287757bccce6671e7870ed747f": {
                "profile_note": "Pools Finance standalone staking (stake/unstake/harvest) · code-identical modules to Pools AMM package · deployer 0x9bd84e61... distinct from AMM deployers",
                "deployer": "0x9bd84e617831511634d8aca9120e90b07ba9e4fd920029e1fe4c887fc8599841",
            },
            "0x9f1ce3f4adf2c1090e82741e596695a384d434435aff16854f1a726a866bc8b8": {
                "profile_note": "TokenLabs Forge AMM pool (pool::swap_a_to_b, Cetus-style factory) · published by TokenLabs deployer · launched 2026-10-04",
                "deployer": "0x5555679093281ffa85c51c24b55fc45ff0f1bb6a57c0bee2c61eae3d5b54ae7c",
            },
            "0xf603fd31367b5093d7ea9a62044311d7ebfd63af5df98c0e0c4f11c4afb497d2": {
                "profile_note": "bank flash-loan lending (flash_borrow/flash_repay) · launched 2026-06-05",
                "deployer": "0x6f5dab302061f9db95f4d6dbbf0e25cceb2b38cb482b56bc0b00e633c44ce546",
            },
            "0xeeec69cc984a6bb2d5b3937dc9f74b4e099e3e87c9d77bc96787a32f5b912eee": {
                "profile_note": "arena gaming (heartbeat/record_kill/join) · NEW 2026-12-08",
                "deployer": "0x351b74d5d8b4cd926bc89c5566bc89cb555dfa01ac2e4b49069e1d7f62439018",
            },
            "0x7400af41a9b9d7e4502bc77991dbd1171f90855564fd28afa172a5057beb083b": {
                "profile_note": "Virtue Money account lib (account::request, double/float math) · referenced by all Virtue vault packages · deployer 0xf67d0193...",
                "deployer": "0xf67d0193e9cd65c3c8232dbfe0694eb9e14397326bdc362a4fe9d590984f5a12",
            },
            "0x86aa277cf34776edba2ccf29b2c61a1b49d652a34c5a2321e787ca717412fd10": {
                "profile_note": "Virtue Money incentives (VirtueBorrowIncentive/VirtuePoolIncentive checkers) · deployer 0xf67d0193...",
                "deployer": "0xf67d0193e9cd65c3c8232dbfe0694eb9e14397326bdc362a4fe9d590984f5a12",
            },
            "0x1fcc755517ad561839bcfe7cda75459b39881d9d54a75ba972ed00d0b635fc93": {
                "profile_note": "Virtue Money points (VirtuePointWitness, emit_point) · succeeded predecessor 0x745a1c67... on 2025-10-29",
                "deployer": "0xf67d0193e9cd65c3c8232dbfe0694eb9e14397326bdc362a4fe9d590984f5a12",
            },
            "0x661937ee7f999fc4040464bd3de66ba413c2644d3970b7027dece7773f2663bf": {
                "profile_note": "vault claim-pass distribution (claim_coins_with_pass) · serial-experimenter deployer (37 publishes: giftdrop/games/demo coins)",
                "deployer": "0xb8b1380eb2f879440e6f568edbc3aab46b54c48b8bfe81acbc1b4cf15a2706c6",
            },
            "0x3286665f7e994354d5a8c73dbc82ac04398de34c7bf68945f85a5927e4758e7d": {
                "profile_note": "WoT-ID offline mailbox (deposit/claim encrypted messages) · v1 by legacy WoT deployer 0x45745c3d..., current by 0x9ec28685...",
                "deployer": "0x9ec2868547a129b4cf8a44eec40ffaa51355230eb2ce87ef0d780a6c3195330b",
            },
            "0x9d2108dc73f5ebf2b35135154d0b2237a4e882b357cd901040c2cd21d9bcce86": {
                "profile_note": "bank deposit/withdraw permits (bank::deposit/withdraw) · two-wallet loop pattern · name unverified",
                "deployer": "0xb9cf086f7e5e7932901b00e13310cd4ea53fe891722deaea4fbe50b348efc92e",
            },
            "0x365c5a0b2e833cdd5a16e54538ded66f5ff1580aa43bf9d9db6ee5a35e8cb8e2": {
                "profile_note": "music catalog anchoring (songs::anchor_song, ISRC/sha256) · one-shot 184-TX batch 2026-11-28 · label unverified",
                "deployer": "0x7a9afb1a0c969b293bb65c59bb8f2f8145601a1dfe6e63d991d67330741ec584",
            },
            "0x4d62811016a2e0a3a44adcdaaf1f8fc46aa2e807ccb208dfb4cb00642a668b2a": {
                "profile_note": "LiquidLink invitation registry (core::init_invitation) · same deployer as iota_liquidlink_profile packages · reactivated 2026-11",
                "deployer": "0xd6a54ff7f851b58c19729c11d210d46fd46d702b9d9caff78747de1914c934ee",
            },
        }
        trending_unlabeled_packages: list[dict[str, Any]] = []
        for rr in radar_raw_rows:
            pkg_id = str(rr.get("package_id") or rr.get("p.package_id") or "").strip().lower()
            if not pkg_id:
                continue
            first_seen_iso = format_iso_utc(rr.get("first_seen_utc") or rr.get("f.first_seen_utc"))
            last_seen_iso = format_iso_utc(rr.get("last_seen_utc") or rr.get("p.last_seen_utc"))
            is_new_30d = bool(first_seen_iso and first_seen_iso[:10] >= cutoff_30d_start)
            trending_unlabeled_packages.append(
                {
                    "package_id": pkg_id,
                    "iotascan_url": f"https://iotascan.com/mainnet/object/{pkg_id}",
                    "top_modules": [str(m) for m in (rr.get("top_modules") or rr.get("p.top_modules") or []) if m],
                    "top_functions": [str(f) for f in (rr.get("top_functions") or rr.get("p.top_functions") or []) if f],
                    "tx_7d": int(rr.get("tx_7d") or rr.get("p.tx_7d") or 0),
                    "tx_30d": int(rr.get("tx_30d") or rr.get("p.tx_30d") or 0),
                    "unique_senders_30d": int(rr.get("unique_senders_30d") or 0),
                    "first_seen_utc": first_seen_iso,
                    "last_seen_utc": last_seen_iso,
                    "is_new_30d": is_new_30d,
                    "profile_note": (radar_profiles.get(pkg_id) or {}).get("profile_note"),
                    "deployer": (radar_profiles.get(pkg_id) or {}).get("deployer"),
                }
            )

        # ------------------------------------------------------------------
        # Overview Composition Bar Rollover Breakdown (0 extra SU — pure Python)
        # Includes uniform `gas_burned_iota` on EVERY bucket (incl. consensus_noise: 0)
        # AND on EVERY constituent entity across all 5 windows (14d/30d/90d/180d/all).
        # ------------------------------------------------------------------
        window_cutoffs: dict[str, str | None] = {
            "14d": cutoff_14d_start,
            "30d": cutoff_30d_start,
            "90d": cutoff_90d_start,
            "180d": cutoff_180d_start,
            "all": None,
        }
        bucket_specs = (
            ("hft_fee_paying", "hft_fee_paying", "hft_fee_paying_tx", "hft_gas_burned_iota", True),
            ("iota_frameworks", "iota_framework", "iota_frameworks_tx", "iota_frameworks_gas_iota", False),
            ("real_world_projects", "real_world_project", "real_world_projects_tx", "real_world_projects_gas_iota", False),
            ("defi_bridge_native", "defi_bridge_infra", "defi_bridge_native_tx", "defi_bridge_native_gas_iota", False),
        )
        overview_bucket_breakdown: dict[str, dict[str, Any]] = {}
        for wkey, w_start in window_cutoffs.items():
            aw_row = activity_windows.get(wkey) or {}
            win_out: dict[str, Any] = {
                "consensus_noise": {
                    "bucket_tx": int(aw_row.get("consensus_noise_tx") or 0),
                    "gas_burned_iota": 0,
                    "non_exclusive": False,
                    "entities": [],
                }
            }
            for bucket_name, entity_group_key, aw_tx_key, aw_gas_key, is_non_exclusive in bucket_specs:
                bucket_tx = int(aw_row.get(aw_tx_key) or 0)
                bucket_gas = float(aw_row.get(aw_gas_key) or 0.0)
                constituents: list[dict[str, Any]] = []
                tracked_sum = 0
                tracked_gas_sum = 0.0
                for ent in onchain_entities:
                    if ent.get("entity_group") != entity_group_key:
                        continue
                    eid = str(ent["id"])
                    day_map = entity_daily_tx.get(eid) or {}
                    gas_map = entity_daily_gas.get(eid) or {}
                    ent_tx = (
                        sum(day_map.values())
                        if w_start is None
                        else sum(cnt for d, cnt in day_map.items() if w_start <= d <= last_complete_day_utc)
                    )
                    if ent_tx <= 0:
                        continue
                    ent_gas = (
                        sum(gas_map.values())
                        if w_start is None
                        else sum(gv for d, gv in gas_map.items() if w_start <= d <= last_complete_day_utc)
                    )
                    tracked_sum += ent_tx
                    tracked_gas_sum += ent_gas
                    constituents.append(
                        {
                            "id": eid,
                            "name": str(ent["name"]),
                            "tx": int(ent_tx),
                            "gas_burned_iota": compact_num(ent_gas, 2),
                            "share_pct": round((ent_tx / bucket_tx) * 100.0, 2)
                            if bucket_tx > 0
                            else 0.0,
                        }
                    )
                if bucket_name == "defi_bridge_native" and bucket_tx > tracked_sum:
                    residual_tx = bucket_tx - tracked_sum
                    residual_gas = max(0.0, bucket_gas - tracked_gas_sum)
                    constituents.append(
                        {
                            "id": "native-and-unattributed",
                            "name": "Native Transfers, Staking & Unattributed Apps",
                            "tx": int(residual_tx),
                            "gas_burned_iota": compact_num(residual_gas, 2),
                            "share_pct": round((residual_tx / bucket_tx) * 100.0, 2)
                            if bucket_tx > 0
                            else 0.0,
                            "is_residual": True,
                        }
                    )
                constituents.sort(key=lambda item: item["tx"], reverse=True)
                bucket_non_excl = is_non_exclusive
                bucket_entry: dict[str, Any] = {
                    "bucket_tx": bucket_tx,
                    "gas_burned_iota": compact_num(bucket_gas, 2),
                    "non_exclusive": bucket_non_excl,
                    "entities": constituents,
                }
                if bucket_name == "hft_fee_paying" and is_non_exclusive:
                    bucket_entry["note"] = (
                        "Pyth Lazer oracle updates are co-invoked inside REAL Markets PTBs; "
                        "constituent touch shares may sum above 100%."
                    )
                elif bucket_name == "iota_frameworks":
                    sr_moved_tx = sum(
                        sum(shared_rail_daily_tx.get(str(sr_e["id"]), {}).values())
                        if w_start is None
                        else sum(
                            cnt
                            for d, cnt in (
                                shared_rail_daily_tx.get(str(sr_e["id"])) or {}
                            ).items()
                            if w_start <= d <= last_complete_day_utc
                        )
                        for sr_e in shared_rail_entities
                        if sr_e.get("entity_group") == "real_world_project"
                    )
                    sr_moved_gas = sum(
                        sum(shared_rail_daily_gas.get(str(sr_e["id"]), {}).values())
                        if w_start is None
                        else sum(
                            gv
                            for d, gv in (
                                shared_rail_daily_gas.get(str(sr_e["id"])) or {}
                            ).items()
                            if w_start <= d <= last_complete_day_utc
                        )
                        for sr_e in shared_rail_entities
                        if sr_e.get("entity_group") == "real_world_project"
                    )
                    if sr_moved_tx > 0:
                        bucket_entry["non_exclusive"] = True
                        bucket_entry["attributed_to_projects_tx"] = int(sr_moved_tx)
                        bucket_entry["attributed_to_projects_gas_iota"] = compact_num(sr_moved_gas, 2)
                        bucket_entry["note"] = (
                            "Macro bucket counts unattributed IOTA Foundation Framework calls only "
                            "(zero double-counting); verified shared-rail tenant TXs (TWIN Era 2, "
                            "IOTA Trade Finance, IncucaiID, Siemens/ifak, TuringCerts v2, Seedlot, Orobo) are attributed "
                            "to Real-World Projects, while individual framework rows reflect full rail throughput."
                        )
                win_out[bucket_name] = bucket_entry
            overview_bucket_breakdown[wkey] = win_out

        # ------------------------------------------------------------------
        # Transparent Attribution Coverage Summary (0 extra SU — exact Query 1B partition)
        # Includes per-framework shared-rail attribution % AND 7D drift_alert guardrail (>5% PTBs).
        # ------------------------------------------------------------------
        cov_windows_out: dict[str, dict[str, Any]] = {}
        shared_rail_fw_ids = ("iota-notarization", "iota-identity", "iota-audit-trails", "iota-hierarchies")
        for wkey, w_start in (
            ("30d", cutoff_30d_start),
            ("90d", cutoff_90d_start),
            ("180d", cutoff_180d_start),
            ("all", None),
        ):
            aw = activity_windows.get(wkey) or {}
            tot_tx = int(aw.get("total_tx") or 0)
            sys_tx = int(aw.get("consensus_noise_tx") or 0)
            ptb_tx = int(aw.get("fee_paying_ptb_tx") or 0)
            hft_tx = int(aw.get("hft_fee_paying_tx") or 0)
            rwp_tx = int(aw.get("real_world_projects_tx") or 0)
            fw_tx = int(aw.get("iota_frameworks_tx") or 0)
            tot_gas = float(aw.get("total_gas_burned_iota") or 0.0)
            hft_gas = float(aw.get("hft_gas_burned_iota") or 0.0)

            defi_tr_tx = native_tx = unattr_tx = 0
            defi_tr_gas = native_gas = unattr_gas = 0.0
            for d_str, prow in ptb_by_day.items():
                if d_str >= server_today_utc:
                    continue
                if w_start is not None and not (w_start <= d_str <= last_complete_day_utc):
                    continue
                defi_tr_tx += int(prow.get("cov_defi_tracked_tx") or 0)
                defi_tr_gas += float(prow.get("cov_defi_tracked_gas") or 0.0)
                native_tx += int(prow.get("cov_native_core_tx") or 0)
                native_gas += float(prow.get("cov_native_core_gas") or 0.0)
                unattr_tx += int(prow.get("cov_unattr_apps_tx") or 0)
                unattr_gas += float(prow.get("cov_unattr_apps_gas") or 0.0)

            named_proto_tx = hft_tx + rwp_tx + fw_tx + defi_tr_tx
            explained_tx = named_proto_tx + native_tx
            non_hft_tx = max(0, ptb_tx - hft_tx)
            non_hft_explained_tx = max(0, non_hft_tx - unattr_tx)
            non_hft_move_app_tx = rwp_tx + fw_tx + defi_tr_tx + unattr_tx
            non_hft_move_app_attr_tx = rwp_tx + fw_tx + defi_tr_tx

            gas_explained = max(0.0, tot_gas - unattr_gas)
            non_hft_gas = max(0.0, tot_gas - hft_gas)
            non_hft_gas_explained = max(0.0, non_hft_gas - unattr_gas)

            # Shared-rail project attribution coverage across the 4 shared Foundation rails
            sr_by_fw: dict[str, dict[str, Any]] = {}
            sr_proj_tx = 0
            sr_rails_total_tx = 0
            for fw_id in shared_rail_fw_ids:
                fw_tot_w = (
                    sum((entity_daily_tx.get(fw_id) or {}).values())
                    if w_start is None
                    else sum(
                        cnt
                        for d, cnt in (entity_daily_tx.get(fw_id) or {}).items()
                        if w_start <= d <= last_complete_day_utc
                    )
                )
                fw_attr_w = sum(
                    sum(((shared_rail_fw_daily_tx.get(str(sr_e["id"])) or {}).get(fw_id) or {}).values())
                    if w_start is None
                    else sum(
                        cnt
                        for d, cnt in (((shared_rail_fw_daily_tx.get(str(sr_e["id"])) or {}).get(fw_id) or {})).items()
                        if w_start <= d <= last_complete_day_utc
                    )
                    for sr_e in shared_rail_entities
                    if sr_e.get("entity_group") == "real_world_project"
                )
                fw_attr_clamped = min(fw_tot_w, fw_attr_w)
                fw_unattr_w = max(0, fw_tot_w - fw_attr_clamped)
                sr_rails_total_tx += fw_tot_w
                sr_proj_tx += fw_attr_clamped
                sr_by_fw[fw_id] = {
                    "total_tx": fw_tot_w,
                    "attributed_tx": fw_attr_clamped,
                    "unattributed_tx": fw_unattr_w,
                    "attributed_pct": round((fw_attr_clamped / fw_tot_w) * 100.0, 2)
                    if fw_tot_w > 0
                    else None,
                }

            cov_windows_out[wkey] = {
                "date_range_utc": aw.get("date_range_utc") or [],
                "total_tx": tot_tx,
                "consensus_noise_tx": sys_tx,
                "fee_paying_ptb_tx": ptb_tx,
                "hft_fee_paying_tx": hft_tx,
                "real_world_projects_tx": rwp_tx,
                "iota_frameworks_unattributed_tx": fw_tx,
                "tracked_defi_bridge_tx": defi_tr_tx,
                "native_core_only_tx": native_tx,
                "unattributed_move_apps_tx": unattr_tx,
                "fee_paying_named_protocol_tx": named_proto_tx,
                "fee_paying_named_protocol_pct": round((named_proto_tx / ptb_tx) * 100.0, 2)
                if ptb_tx > 0
                else 0.0,
                "fee_paying_explained_tx": explained_tx,
                "fee_paying_explained_pct": round((explained_tx / ptb_tx) * 100.0, 2)
                if ptb_tx > 0
                else 0.0,
                "non_hft_fee_paying_tx": non_hft_tx,
                "non_hft_explained_tx": non_hft_explained_tx,
                "non_hft_explained_pct": round((non_hft_explained_tx / non_hft_tx) * 100.0, 2)
                if non_hft_tx > 0
                else 0.0,
                "non_hft_move_app_tx": non_hft_move_app_tx,
                "non_hft_move_app_attributed_tx": non_hft_move_app_attr_tx,
                "non_hft_move_app_attributed_pct": round(
                    (non_hft_move_app_attr_tx / non_hft_move_app_tx) * 100.0, 2
                )
                if non_hft_move_app_tx > 0
                else 0.0,
                "total_gas_burned_iota": compact_num(tot_gas, 2),
                "tracked_defi_bridge_gas_iota": compact_num(defi_tr_gas, 2),
                "native_core_only_gas_iota": compact_num(native_gas, 2),
                "unattributed_move_apps_gas_iota": compact_num(unattr_gas, 2),
                "gas_explained_iota": compact_num(gas_explained, 2),
                "gas_explained_pct": round((gas_explained / tot_gas) * 100.0, 2)
                if tot_gas > 0
                else 0.0,
                "non_hft_gas_burned_iota": compact_num(non_hft_gas, 2),
                "non_hft_gas_explained_pct": round((non_hft_gas_explained / non_hft_gas) * 100.0, 2)
                if non_hft_gas > 0
                else 0.0,
                "shared_rail_total_tx": sr_rails_total_tx,
                "shared_rail_attributed_to_projects_tx": sr_proj_tx,
                "shared_rail_attributed_pct": round(
                    min(100.0, (sr_proj_tx / sr_rails_total_tx) * 100.0), 2
                )
                if sr_rails_total_tx > 0
                else 0.0,
                "shared_rail_by_framework": sr_by_fw,
            }

        # Lightweight Upgrade Drift Guardrail: alert if any unattributed package exceeds 5% of 7D PTBs
        ptb_7d = int((activity_windows.get("7d") or {}).get("fee_paying_ptb_tx") or 0)
        drift_threshold_pct = 5.0
        drift_packages: list[dict[str, Any]] = []
        if ptb_7d > 0:
            for rpkg in trending_unlabeled_packages:
                share_7d_pct = round((int(rpkg.get("tx_7d") or 0) / ptb_7d) * 100.0, 2)
                if share_7d_pct >= drift_threshold_pct:
                    drift_packages.append(
                        {
                            "package_id": rpkg["package_id"],
                            "tx_7d": int(rpkg.get("tx_7d") or 0),
                            "share_of_7d_ptb_pct": share_7d_pct,
                            "top_modules": rpkg.get("top_modules") or [],
                            "iotascan_url": rpkg.get("iotascan_url"),
                        }
                    )

        coverage_summary = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "drift_alert": len(drift_packages) > 0,
            "drift_threshold_pct": drift_threshold_pct,
            "drift_packages": drift_packages,
            "windows": cov_windows_out,
            "methodology_note": (
                "Exact mutually exclusive decomposition of 100% of fee-paying PTBs across complete UTC days. "
                "Explained TX = HFT + Real-World Projects + IOTA Frameworks + Tracked DeFi/Bridge/Infra + "
                "Pure Native Transfers/Staking (0x1/0x2/0x3/0x107a). Unattributed Move Apps = PTBs invoking "
                "non-core Move packages not yet mapped in registry/entities.yaml. Drift alert fires if any "
                "unattributed Move package exceeds 5% of trailing 7D fee-paying PTBs."
            ),
        }

        deployer_watch_discoveries = {
            we_id: {
                "deployers": [
                    normalize_addr(d)
                    for d in ((entities_by_id.get(we_id) or {}).get("deployers") or [])
                    if d
                ],
                "total_packages_tracked": len(dynamic_pkgs_by_eid.get(we_id) or []),
                "newly_discovered_packages": newly_discovered_by_eid.get(we_id) or [],
                "publish_count_all_time": len(discovered_rows_by_eid.get(we_id) or []),
            }
            for we_id in sorted(dynamic_pkgs_by_eid.keys())
        }

        # ------------------------------------------------------------------
        # Query 12 (Wave 3 Phase B): Network Adoption, Gasless UX & DeFi Deep-Dive
        # Lean complete-UTC-day rollups (~50k–60k SU combined)
        # ------------------------------------------------------------------
        turing_sponsors = [
            normalize_addr(s)
            for s in ((entities_by_id.get("turingcerts") or {}).get("shared_rail_sponsors") or [])
            if s
        ]
        if not turing_sponsors:
            turing_sponsors = [
                "0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4",
                "0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710",
            ]
        pools_amm_pkgs = [
            p
            for p in _entity_pkgs(entities_by_id, "pools-finance")
            if p
            in (
                "0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332",
                "0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885",
                "0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724",
                "0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357",
            )
        ] or [
            "0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332",
            "0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885",
            "0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724",
            "0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357",
        ]

        # 12.1 VUSD Top-10 Holders (~612 SU)
        vusd_top10_sql = f"""
SELECT
    owner_address,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e6, 2) AS bal_vusd,
    count() AS rows,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.balance_changes
WHERE coin_type = '{VUSD_COIN_TYPE}'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY owner_address
ORDER BY bal_vusd DESC
LIMIT 10
"""
        vusd_top10_rows = _exec("vusd_top10_holders", vusd_top10_sql, size=20)

        # 12.2 Pools Finance 30D Swap Volume (~610 SU)
        pools_swaps_sql = f"""
SELECT
    JSONExtractString(fields, 'pool_id') AS pool_id,
    count() AS swaps_30d,
    uniqExact(JSONExtractString(fields, 'sender')) AS unique_swappers_30d,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) AS sum_a_in_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) AS sum_a_out_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) AS sum_b_in_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) AS sum_b_out_raw
FROM iota.events
WHERE package_id IN ({_sql_hex_list(pools_amm_pkgs)})
  AND type LIKE '%::amm_swap::SwapEvent'
  AND toDate(timestamp) >= toDate('{cutoff_30d_start}')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY pool_id
ORDER BY swaps_30d DESC
"""
        pools_swaps_rows = _exec("pools_finance_swaps_30d", pools_swaps_sql, size=100)

        # 12.3 USDT0 LayerZero OFT Bridge Flows (~623 SU)
        usdt0_oft_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    if(type LIKE '%OFTReceivedEvent', 'in', 'out') AS direction,
    JSONExtractUInt(fields, 'src_eid') AS src_eid,
    JSONExtractUInt(fields, 'dst_eid') AS dst_eid,
    count() AS tx_count,
    round(sum(toFloat64(if(
        type LIKE '%OFTReceivedEvent',
        toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"')),
        toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))
    ))) / 1e6, 2) AS amount_usd
FROM iota.events
WHERE package_id = '{USDT0_OFT_PACKAGE_ID}'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY day_utc, direction, src_eid, dst_eid
ORDER BY day_utc ASC, direction ASC
"""
        usdt0_oft_rows = _exec("usdt0_oft_bridge_flows", usdt0_oft_sql, size=2000)

        # 12.4 DeFi & LST Token Wallet Holders (~813 SU)
        defi_holders_sql = f"""
WITH bals AS (
    SELECT
        coin_type,
        owner_address,
        sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) AS raw_bal,
        min(timestamp) AS first_ts,
        max(timestamp) AS last_ts
    FROM iota.balance_changes
    WHERE coin_type IN (
        '{STIOTA_COIN_TYPE}',
        '{VIOTA_COIN_TYPE}',
        '{IBTC_COIN_TYPE}',
        '{VUSD_COIN_TYPE}',
        '{USDT0_COIN_TYPE}'
    )
      AND toDate(timestamp) < toDate('{server_today_utc}')
    GROUP BY coin_type, owner_address
)
SELECT
    coin_type,
    countIf(raw_bal > 0) AS holders_gt0,
    countIf(raw_bal > 1000) AS holders_gt_dust,
    toString(min(first_ts)) AS token_first_seen_utc,
    toString(max(last_ts)) AS token_last_seen_utc
FROM bals
GROUP BY coin_type
"""
        defi_holders_rows = _exec("defi_token_holders", defi_holders_sql, size=20)

        # 12.5 Echo Protocol iBTC Bridge Status & Freeze Check (~210 SU)
        # Filter package_id across ALL 5 Echo upgrade packages (v1..v5) so post-upgrade
        # events (incl. May 21, 2026 EmergencyOpEvent freeze) are never missed!
        echo_ibtc_pkgs = _entity_pkgs(entities_by_id, "echo-ibtc") or [
            IBTC_PACKAGE_ID,
            "0xc764ca3e3d5aceb11f619d355a48707ba47aa8be4c520144adebb5fa264962ba",
            "0xf88f24daf8c958b85329ad615b010a04dac31f6b51bd08cc642fac0bd265fa6c",
            "0xcf40230e7ceb03f3954ae3205162f1de3464993b389491ed88f916e5d083b319",
            "0x646ebba1e4fd362648ae431d1afd6294727f821d1a597b835a3fb45153670673",
        ]
        ibtc_status_sql = f"""
SELECT
    multiIf(
        type LIKE '%::bridge::EmergencyOpEvent', 'emergency_op',
        type LIKE '%::bridge::TokenTransferClaimed', 'claim',
        type LIKE '%::bridge::TokenWithdrawEvent', 'withdraw',
        'other'
    ) AS event_kind,
    count() AS event_count,
    toString(min(timestamp)) AS first_ts_utc,
    toString(max(timestamp)) AS last_ts_utc,
    argMax(fields, timestamp) AS latest_fields
FROM iota.events
WHERE package_id IN ({_sql_hex_list(echo_ibtc_pkgs)})
  AND (
      type LIKE '%::bridge::EmergencyOpEvent'
      OR type LIKE '%::bridge::TokenTransferClaimed'
      OR type LIKE '%::bridge::TokenWithdrawEvent'
  )
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY event_kind
"""
        ibtc_status_rows = _exec("ibtc_bridge_status", ibtc_status_sql, size=20)

        # 12.6 IOTA Names (.iota) Monthly Events + Call Breakdown (~408 + 412 SU)
        names_ev_sql = f"""
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(type LIKE '%NameRecordAddedEvent') AS added,
    countIf(type LIKE '%NameRecordRemovedEvent') AS removed,
    countIf(type LIKE '%TargetAddressSetEvent') AS target_set,
    countIf(type LIKE '%ReverseLookupSetEvent') AS reverse_set,
    countIf(type LIKE '%ReverseLookupUnsetEvent') AS reverse_unset,
    countIf(type LIKE '%UserDataSetEvent') AS user_data_set
FROM iota.events
WHERE package_id = '{IOTA_NAMES_PACKAGE_ID}'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY month_utc
ORDER BY month_utc ASC
"""
        names_ev_rows = _exec("iota_names_events_monthly", names_ev_sql, size=100)

        names_calls_sql = f"""
SELECT module, function, count() AS calls, uniqExact(digest) AS txs
FROM iota.move_calls
WHERE package = '{IOTA_NAMES_PACKAGE_ID}'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY module, function
ORDER BY txs DESC
LIMIT 20
"""
        names_calls_rows = _exec("iota_names_calls_summary", names_calls_sql, size=30)

        # 12.7 Emerging Protocols (Cyberperp v1+v2, IF Gate, Idunn Staking IDUNN+BALDUR) (~816 SU)
        emerging_pkgs = list(
            dict.fromkeys(
                _entity_pkgs(entities_by_id, "cyberperp-cplp", "iota-foundation-gate", "idunn-staking")
                + [
                    IDUNN_CORE_PACKAGE_ID,
                    IDUNN_RULES_V1_PACKAGE_ID,
                    IDUNN_RULES_PACKAGE_ID,
                    BALDUR_PACKAGE_ID,
                    BALDUR_RULES_PACKAGE_ID,
                ]
            )
        )
        emerging_sql = f"""
SELECT
    package,
    count() AS calls,
    uniqExact(digest) AS txs_all,
    uniqExactIf(digest, toDate(timestamp) >= toDate('{cutoff_30d_start}')) AS txs_30d,
    toString(min(timestamp)) AS first_seen_utc,
    toString(max(timestamp)) AS last_seen_utc
FROM iota.move_calls
WHERE package IN ({_sql_hex_list(emerging_pkgs)})
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY package
"""
        emerging_rows = _exec("emerging_protocols_summary", emerging_sql, size=30)

        # 12.8 180D Daily TX Economics (Success %, Gasless %, Median/P95 Gas) (~13.9k SU)
        tx_econ_180d_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    count() AS total_tx,
    countIf(is_system_tx = 0) AS ptb_tx,
    countIf(is_system_tx = 0 AND status = 'success') AS ptb_success_tx,
    countIf(is_system_tx = 0 AND sender != gas_owner) AS gasless_ptb_tx,
    if(countIf(is_system_tx = 0) > 0, round(quantile(0.5)(if(is_system_tx = 0, gas_used_computation_cost / 1e9, NULL)), 6), 0.0) AS median_comp_gas_iota,
    if(countIf(is_system_tx = 0) > 0, round(quantile(0.95)(if(is_system_tx = 0, gas_used_computation_cost / 1e9, NULL)), 6), 0.0) AS p95_comp_gas_iota,
    if(countIf(is_system_tx = 0) > 0, round(quantile(0.5)(if(is_system_tx = 0, (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NULL)), 6), 0.0) AS median_net_gas_iota,
    if(countIf(is_system_tx = 0) > 0, round(quantile(0.95)(if(is_system_tx = 0, (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NULL)), 6), 0.0) AS p95_net_gas_iota
FROM iota.transactions
WHERE toDate(timestamp) >= toDate('{cutoff_180d_start}')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY day_utc
ORDER BY day_utc ASC
"""
        tx_econ_30d_rows = _exec("tx_economics_180d", tx_econ_180d_sql, size=300)

        # 12.9 Monthly Move Package Deployments Since Genesis (~9,085 SU)
        monthly_pub_sql = f"""
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(publish_count > 0) AS publish_txs,
    sum(publish_count) AS packages_published,
    uniqExactIf(sender, publish_count > 0) AS unique_deployers,
    countIf(publish_count > 0 AND status = 'success') AS success_publish_txs,
    countIf(publish_count > 0 AND sender IN ({_sql_hex_list(salus_deployers)})) AS salus_batch_publishes
FROM iota.transactions
WHERE is_system_tx = 0
  AND timestamp >= toDateTime('{GENESIS_DATE_UTC} 00:00:00')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY month_utc
ORDER BY month_utc ASC
"""
        monthly_pub_rows = _exec("monthly_move_publishes", monthly_pub_sql, size=100)

        # 12.10 Unified Single-Scan Active & New Sender Cohorts + 180D Sustainable DAU + 26W WAU (~24k SU)
        # Scans iota.transactions ONCE via GROUPING SETS, feeding daily_30d/90d/180d & weekly_13w/26w!
        hft_sql_list = _sql_hex_list(hft_pkgs)
        tc_sql_list = _sql_hex_list(turing_sponsors)
        unified_senders_sql = f"""
WITH per_sender AS (
    SELECT
        sender,
        min(toDate(timestamp)) AS first_day,
        minIf(toDate(timestamp), NOT hasAny(move_calls.package, [{hft_sql_list}])) AS first_non_hft_day,
        max(toDate(timestamp)) AS last_day,
        maxIf(toDate(timestamp), NOT hasAny(move_calls.package, [{hft_sql_list}])) AS last_non_hft_day,
        maxIf(toDate(timestamp), NOT hasAny(move_calls.package, [{hft_sql_list}]) AND gas_owner NOT IN ({tc_sql_list})) AS last_organic_day,
        countIf(gas_owner NOT IN ({tc_sql_list})) AS non_tc_txs,
        countIf(toDate(timestamp) >= toDate('{cutoff_30d_start}') AND gas_owner IN ({tc_sql_list})) AS tc_txs_30d,
        groupUniqArrayIf(
            tuple(
                toDate(timestamp),
                toUInt8(
                    if(NOT hasAny(move_calls.package, [{hft_sql_list}]), 1, 0)
                    + if(gas_owner NOT IN ({tc_sql_list}), 2, 0)
                    + if(gas_owner IN ({tc_sql_list}), 4, 0)
                    + if(NOT hasAny(move_calls.package, [{hft_sql_list}]) AND gas_owner NOT IN ({tc_sql_list}), 8, 0)
                )
            ),
            toDate(timestamp) >= toDate('{cutoff_180d_start}')
        ) AS d180_events
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{GENESIS_DATE_UTC}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
    GROUP BY sender
),
expanded AS (
    SELECT
        sender,
        first_day,
        first_non_hft_day,
        last_day,
        last_non_hft_day,
        last_organic_day,
        non_tc_txs,
        tc_txs_30d,
        ev.1 AS act_day,
        ev.2 AS mask,
        toStartOfWeek(ev.1, 1) AS act_week
    FROM per_sender
    ARRAY JOIN if(empty(d180_events), [tuple(toDate('1970-01-01'), toUInt8(0))], d180_events) AS ev
)
SELECT
    if(grouping(act_day) = 0, 'daily', if(grouping(act_week) = 0, 'weekly', 'summary')) AS row_type,
    if(grouping(act_day) = 0, toString(act_day), if(grouping(act_week) = 0, toString(act_week), 'ALL')) AS bucket_utc,
    uniqExactIf(act_day, act_day >= toDate('{cutoff_180d_start}')) AS days_covered,
    uniqExact(sender) AS all_time_senders,
    uniqExactIf(sender, non_tc_txs > 0) AS all_time_excl_turingcerts,
    uniqExactIf(sender, last_day >= toDate('{cutoff_90d_start}')) AS active_90d_all,
    uniqExactIf(sender, last_day >= toDate('{cutoff_90d_start}') AND non_tc_txs > 0) AS active_90d_excl_turingcerts,
    uniqExactIf(sender, last_day >= toDate('{cutoff_30d_start}')) AS active_30d_all,
    uniqExactIf(sender, last_day >= toDate('{cutoff_7d_start}')) AS active_7d_all,
    uniqExactIf(sender, first_non_hft_day >= toDate('{GENESIS_DATE_UTC}')) AS all_time_non_hft_senders,
    uniqExactIf(sender, last_non_hft_day >= toDate('{cutoff_90d_start}')) AS active_90d_non_hft,
    uniqExactIf(sender, last_non_hft_day >= toDate('{cutoff_30d_start}')) AS active_30d_non_hft,
    uniqExactIf(sender, last_non_hft_day >= toDate('{cutoff_7d_start}')) AS active_7d_non_hft,
    uniqExactIf(sender, last_day >= toDate('{cutoff_30d_start}') AND non_tc_txs > 0) AS active_30d_excl_turingcerts,
    uniqExactIf(sender, last_organic_day >= toDate('{cutoff_30d_start}')) AS mau_organic_30d,
    uniqExactIf(sender, last_organic_day >= toDate('{cutoff_90d_start}')) AS mau_organic_90d,
    uniqExactIf(sender, last_organic_day >= toDate('{cutoff_180d_start}')) AS mau_organic_180d,
    uniqExactIf(sender, tc_txs_30d > 0) AS turingcerts_30d_recipients,
    uniqExactIf(sender, first_day >= toDate('{cutoff_30d_start}')) AS new_30d_all,
    uniqExactIf(sender, first_day >= toDate('{cutoff_30d_start}') AND non_tc_txs > 0) AS new_30d_excl_turingcerts,
    uniqExactIf(sender, first_day >= toDate('{cutoff_90d_start}')) AS new_90d_all,
    uniqExactIf(sender, first_day >= toDate('{cutoff_90d_start}') AND non_tc_txs > 0) AS new_90d_excl_turingcerts,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}')) AS dau_all_ptb,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 1) > 0) AS dau_non_hft,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 2) > 0) AS dau_excl_turingcerts,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 8) > 0 AND first_day < act_day) AS dau_organic_returning,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 8) > 0 AND first_day = act_day) AS dau_organic_new,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 8) > 0 AND first_day < act_week) AS wau_organic_returning,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 8) > 0 AND first_day >= act_week) AS wau_organic_new,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND bitAnd(mask, 4) > 0) AS active_turingcerts,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND first_day = act_day) AS new_senders_all,
    uniqExactIf(sender, act_day >= toDate('{cutoff_180d_start}') AND first_day = act_day AND bitAnd(mask, 2) > 0) AS new_senders_excl_turingcerts
FROM expanded
GROUP BY GROUPING SETS ((), (act_day), (act_week))
HAVING row_type = 'summary'
    OR (row_type = 'daily' AND bucket_utc >= '{cutoff_180d_start}')
    OR (row_type = 'weekly' AND bucket_utc >= toString(toStartOfWeek(toDate('{cutoff_180d_start}'), 1)))
ORDER BY row_type ASC, bucket_utc ASC
"""
        unified_senders_rows = _exec("sender_cohorts_180d_26w", unified_senders_sql, size=300)
        sender_cohort_raw: dict[str, Any] = {}
        daily_senders_rows: list[dict[str, Any]] = []
        weekly_senders_rows: list[dict[str, Any]] = []
        for usr in unified_senders_rows:
            rt = str(usr.get("row_type") or "")
            bk = str(usr.get("bucket_utc") or "")
            if rt == "summary":
                sender_cohort_raw = usr
            elif rt == "daily" and bk >= cutoff_180d_start and bk < server_today_utc:
                daily_senders_rows.append(
                    {
                        "day_utc": bk,
                        "dau_all_ptb": usr.get("dau_all_ptb"),
                        "dau_non_hft": usr.get("dau_non_hft"),
                        "dau_excl_turingcerts": usr.get("dau_excl_turingcerts"),
                        "dau_organic_returning": usr.get("dau_organic_returning"),
                        "dau_organic_new": usr.get("dau_organic_new"),
                        "dau_turingcerts": usr.get("active_turingcerts"),
                        "new_senders_all": usr.get("new_senders_all"),
                        "new_senders_excl_turingcerts": usr.get("new_senders_excl_turingcerts"),
                    }
                )
            elif rt == "weekly" and bk >= "2025-05-01" and int(usr.get("days_covered") or 0) > 0:
                weekly_senders_rows.append(
                    {
                        "week_utc": bk,
                        "days_covered": usr.get("days_covered"),
                        "wau_non_hft": usr.get("dau_non_hft"),
                        "wau_turingcerts": usr.get("active_turingcerts"),
                        "wau_organic_returning": usr.get("wau_organic_returning"),
                        "wau_organic_new": usr.get("wau_organic_new"),
                    }
                )
        daily_senders_rows.sort(key=lambda x: str(x["day_utc"]))
        weekly_senders_rows.sort(key=lambda x: str(x["week_utc"]))
        weekly_senders_13w_rows = weekly_senders_rows

        # Identify the single largest organic DAU spike in trailing 30 complete UTC days (~1.2k SU)
        peak_30d_day = ""
        peak_30d_organic = -1
        for dr in daily_senders_rows:
            d_u = str(dr.get("day_utc") or "")
            if d_u < cutoff_30d_start or d_u >= server_today_utc:
                continue
            org_tot = int(dr.get("dau_organic_returning") or 0) + int(dr.get("dau_organic_new") or 0)
            if org_tot > peak_30d_organic:
                peak_30d_organic = org_tot
                peak_30d_day = d_u

        organic_peak_driver_rows: list[dict[str, Any]] = []
        if peak_30d_day:
            org_peak_sql = f"""
SELECT
    if(
        empty(arrayFilter(p -> p NOT IN (
            '0x1','0x2','0x3','0x107a',
            '0x0000000000000000000000000000000000000000000000000000000000000001',
            '0x0000000000000000000000000000000000000000000000000000000000000002',
            '0x0000000000000000000000000000000000000000000000000000000000000003',
            '0x000000000000000000000000000000000000000000000000000000000000107a'
        ), move_calls.package)),
        'native_core_transfer_staking',
        arrayElement(arrayFilter(p -> p NOT IN (
            '0x1','0x2','0x3','0x107a',
            '0x0000000000000000000000000000000000000000000000000000000000000001',
            '0x0000000000000000000000000000000000000000000000000000000000000002',
            '0x0000000000000000000000000000000000000000000000000000000000000003',
            '0x000000000000000000000000000000000000000000000000000000000000107a'
        ), move_calls.package), 1)
    ) AS driver_pkg,
    uniqExact(sender) AS unique_wallets,
    count() AS tx_count,
    topK(3)(move_calls.module[1]) AS top_modules,
    topK(3)(move_calls.function[1]) AS top_functions
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) = toDate('{peak_30d_day}')
  AND NOT hasAny(move_calls.package, [{hft_sql_list}])
  AND gas_owner NOT IN ({tc_sql_list})
GROUP BY driver_pkg
ORDER BY unique_wallets DESC
LIMIT 10
"""
            organic_peak_driver_rows = _exec("organic_peak_day_driver", org_peak_sql, size=15)

        # ------------------------------------------------------------------
        # Query 13 (Wave 4 Phase B): Deep DeFi, REAL Markets, LSTs, Gas Percentiles,
        # Top Gasless Sponsors, .iota Revenue/Secondary Audit & CEX Cold-Rotations
        # (~75k SU combined; total snapshot budget <= 340,000 SU)
        # ------------------------------------------------------------------
        rm_primary_ent = entities_by_id.get("real-markets-primary") or {}
        rm_primary_exchange_pkgs = list(
            dict.fromkeys(
                [
                    normalize_addr(p.get("address"))
                    for p in (rm_primary_ent.get("packages") or [])
                    if p.get("address") and str(p.get("role") or "").startswith("exchange")
                ]
                + [
                    "0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8",
                    "0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0",
                    "0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b",
                ]
            )
        )
        rm_primary_call_pkgs = list(
            dict.fromkeys(
                rm_primary_exchange_pkgs
                + [
                    normalize_addr(p.get("address"))
                    for p in (rm_primary_ent.get("packages") or [])
                    if p.get("address") and "liquidation" in str(p.get("role") or "")
                ]
                + ["0x54687aea951008bcdbadb761ab9ee26c44b0b143dd9c1adebb9cf603a313c258"]
            )
        )
        rm_secondary_ent = entities_by_id.get("real-markets-secondary") or {}
        rm_secondary_exchange_pkgs = list(
            dict.fromkeys(
                [
                    normalize_addr(p.get("address"))
                    for p in (rm_secondary_ent.get("packages") or [])
                    if p.get("address") and str(p.get("role") or "").startswith("exchange")
                ]
                + [
                    "0xb154e701cac43a5eec0a2db1957427b0ae77d8e47c1e98077e1fa082b6e4e1a1",
                    "0x3c009449c4aec18d2a552a958c9484daa627edbe436b016fcbcdf2ec0f7b5895",
                ]
            )
        )

        # 13.1 REAL Markets All-Time Per-Day x Per-Market Notional USD & Net Fees (10-day chunks, ~16.8k SU)
        rm_trade_chunk_rows: list[dict[str, Any]] = []
        rm_chunk_cursor = datetime.strptime("2026-09-28", "%Y-%m-%d").date()
        rm_chunk_idx = 0
        while rm_chunk_cursor < today_date:
            rm_chunk_end = min(rm_chunk_cursor + timedelta(days=10), today_date)
            c_start = rm_chunk_cursor.strftime("%Y-%m-%d")
            c_end = rm_chunk_end.strftime("%Y-%m-%d")
            rm_chunk_idx += 1
            rm_chunk_sql = f"""
SELECT
    day_utc,
    market_id,
    count() AS fill_rows,
    uniqExact(digest) AS trade_txs,
    countIf(prev_rev > 0 AND rev = prev_rev + 1) AS exact_consec,
    round(sumIf(abs(signed_pos - prev_pos) * px, prev_rev > 0 AND rev = prev_rev + 1) / 2.0, 2) AS total_vol_usd,
    round(sumIf(abs(signed_pos - prev_pos) * px, prev_rev > 0 AND rev = prev_rev + 1 AND account_id NOT IN ({_sql_hex_list(list(RM_TOP2_HALTED_ACCOUNTS))})) / 2.0, 2) AS ex_top2_notional_approx_usd,
    round(sum(trade_fee_usd), 4) AS net_fee_usd,
    countIf(kind = 1) AS liq_fills,
    countIf(kind = 4) AS kind4_fills,
    round(min(px), 6) AS min_px,
    round(max(px), 6) AS max_px,
    groupUniqArray(account_id) AS accounts_arr
FROM (
    SELECT
        toString(toDate(timestamp)) AS day_utc,
        digest,
        JSONExtractString(fields, 'market_id') AS market_id,
        JSONExtractString(fields, 'account_id') AS account_id,
        toUInt64OrZero(JSONExtractString(fields, 'revision')) AS rev,
        JSONExtractUInt(fields, 'kind') AS kind,
        if(JSONExtractBool(fields, 'is_long'), 1.0, -1.0)
            * (toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'open_contracts'), 'value')) / 1e18) AS signed_pos,
        toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'trade_price'), 'value')) / 1e18 AS px,
        any(if(JSONExtractBool(fields, 'is_long'), 1.0, -1.0)
            * (toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'open_contracts'), 'value')) / 1e18))
            OVER (PARTITION BY JSONExtractString(fields, 'account_id'), JSONExtractString(fields, 'market_id')
                  ORDER BY toUInt64OrZero(JSONExtractString(fields, 'revision')) ASC
                  ROWS BETWEEN 1 PRECEDING AND 1 PRECEDING) AS prev_pos,
        any(toUInt64OrZero(JSONExtractString(fields, 'revision')))
            OVER (PARTITION BY JSONExtractString(fields, 'account_id'), JSONExtractString(fields, 'market_id')
                  ORDER BY toUInt64OrZero(JSONExtractString(fields, 'revision')) ASC
                  ROWS BETWEEN 1 PRECEDING AND 1 PRECEDING) AS prev_rev,
        arraySum(arrayMap(
            x -> if(JSONExtractString(x, 'label') = 'TradeFee',
                    if(JSONExtractBool(x, 'is_neg'), 1.0, -1.0) * toFloat64OrZero(JSONExtractString(x, 'value')) / 1e6,
                    0.0),
            JSONExtractArrayRaw(fields, 'balance_updates')
        )) AS trade_fee_usd
    FROM iota.events
    WHERE package_id IN ({_sql_hex_list(rm_primary_exchange_pkgs)})
      AND type LIKE '%::events::Traded%'
      AND toDate(timestamp) >= toDate('{c_start}')
      AND toDate(timestamp) < toDate('{c_end}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
)
GROUP BY day_utc, market_id
ORDER BY day_utc ASC, market_id ASC
"""
            rm_trade_chunk_rows.extend(
                _exec(f"rm_trades_chunk_{rm_chunk_idx:02d}", rm_chunk_sql, size=500)
            )
            rm_chunk_cursor = rm_chunk_end

        # 13.2 REAL Markets All Primary Trading Accounts Concentration (~3,039 SU)
        rm_accounts_sql = f"""
SELECT
    JSONExtractString(fields, 'account_id') AS account_id,
    count() AS fill_events,
    uniqExact(JSONExtractString(fields, 'market_id')) AS markets_traded,
    uniqExact(toDate(timestamp)) AS active_days,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE package_id IN ({_sql_hex_list(rm_primary_exchange_pkgs)})
  AND type LIKE '%::events::Traded%'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY account_id
ORDER BY fill_events DESC
"""
        rm_accounts_rows = _exec("rm_top_accounts_all", rm_accounts_sql, size=1000)

        # 13.3 REAL Markets All-Time Daily Key Move Calls (Liquidations / Deposits / WDs, ~3,028 SU)
        rm_key_calls_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    function,
    count() AS calls,
    uniqExact(digest) AS txs
FROM iota.move_calls
WHERE package IN ({_sql_hex_list(rm_primary_call_pkgs)})
  AND function IN ('liquidate', 'partial_liquidate', 'backstop_liquidate', 'trade', 'deposit_v2', 'request_withdrawal', 'process_withdrawal')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY day_utc, function
ORDER BY day_utc ASC
"""
        rm_key_calls_rows = _exec("rm_key_calls_daily", rm_key_calls_sql, size=2000)

        # 13.4 REAL Markets Secondary Staging Summary (~600 SU)
        rm_sec_summary_sql = f"""
SELECT
    JSONExtractString(fields, 'market_id') AS market_id,
    count() AS fill_events,
    uniqExact(digest) AS trade_txs,
    uniqExact(JSONExtractString(fields, 'account_id')) AS unique_accounts,
    uniqExact(toDate(timestamp)) AS active_days,
    round(min(toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'trade_price'), 'value')) / 1e18), 4) AS min_px,
    round(max(toFloat64OrZero(JSONExtractString(JSONExtractRaw(fields, 'trade_price'), 'value')) / 1e18), 4) AS max_px,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE package_id IN ({_sql_hex_list(rm_secondary_exchange_pkgs)})
  AND type LIKE '%::events::Traded%'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY market_id
ORDER BY fill_events DESC
"""
        rm_sec_summary_rows = _exec("rm_secondary_summary", rm_sec_summary_sql, size=20)

        # 13.5 Pools Finance All-Time Weekly Volume Across All 14 Pools (~1,418 SU)
        pools_weekly_sql = f"""
SELECT
    toString(toMonday(toDate(timestamp))) AS week_utc,
    JSONExtractString(fields, 'pool_id') AS pool_id,
    count() AS swaps,
    uniqExact(JSONExtractString(fields, 'sender')) AS swappers,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) AS a_in,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) AS a_out,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) AS b_in,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) AS b_out
FROM iota.events
WHERE package_id IN ({_sql_hex_list(pools_amm_pkgs)})
  AND type LIKE '%::amm_swap::SwapEvent'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY week_utc, pool_id
ORDER BY week_utc ASC, pool_id ASC
"""
        pools_weekly_rows = _exec("pools_weekly_all_time", pools_weekly_sql, size=1000)

        # 13.6 VUSD All-Time Daily Peg History on IOTA/VUSD Pool (~1,226 SU)
        vusd_peg_daily_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    count() AS swaps,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) / 1e9, 4) AS iota_in,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) / 1e9, 4) AS iota_out,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) / 1e6, 4) AS vusd_in,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) / 1e6, 4) AS vusd_out
FROM iota.events
WHERE package_id IN ({_sql_hex_list(pools_amm_pkgs)})
  AND type LIKE '%::amm_swap::SwapEvent'
  AND JSONExtractString(fields, 'pool_id') = '{POOLS_IOTA_VUSD_POOL_ID}'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY day_utc
ORDER BY day_utc ASC
"""
        vusd_peg_daily_rows = _exec("vusd_iota_daily_all_time", vusd_peg_daily_sql, size=1000)

        # 13.7 USDT0 Top Bridgers (using to_address for IN & from_address for OUT, ~618 SU)
        usdt0_bridgers_sql = f"""
SELECT
    if(type LIKE '%OFTReceivedEvent', lower(JSONExtractString(fields, 'to_address')), lower(JSONExtractString(fields, 'from_address'))) AS user_address,
    countIf(type LIKE '%OFTReceivedEvent') AS in_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, type LIKE '%OFTReceivedEvent'), 2) AS in_usd,
    countIf(type LIKE '%OFTSentEvent') AS out_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, type LIKE '%OFTSentEvent'), 2) AS out_usd,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, type LIKE '%OFTReceivedEvent')
        - sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, type LIKE '%OFTSentEvent'), 2) AS netflow_usd,
    toString(min(timestamp)) AS first_ts_utc,
    toString(max(timestamp)) AS last_ts_utc
FROM iota.events
WHERE package_id = '{USDT0_OFT_PACKAGE_ID}'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY user_address
ORDER BY (in_usd + out_usd) DESC
"""
        usdt0_bridgers_rows = _exec("usdt0_top_bridgers", usdt0_bridgers_sql, size=1000)

        # 13.8 USDT0 Largest Individual Transfers Top 10 IN + Top 10 OUT (~722 SU)
        usdt0_largest_sql = f"""
SELECT * FROM (
    SELECT 'in' AS direction, digest, toString(timestamp) AS ts_utc, lower(JSONExtractString(fields, 'to_address')) AS user_address,
           JSONExtractUInt(fields, 'src_eid') AS peer_eid,
           round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, 2) AS amount_usd
    FROM iota.events
    WHERE package_id = '{USDT0_OFT_PACKAGE_ID}'
      AND type LIKE '%OFTReceivedEvent'
      AND toDate(timestamp) < toDate('{server_today_utc}')
    ORDER BY amount_usd DESC LIMIT 10
)
UNION ALL
SELECT * FROM (
    SELECT 'out' AS direction, digest, toString(timestamp) AS ts_utc, lower(JSONExtractString(fields, 'from_address')) AS user_address,
           JSONExtractUInt(fields, 'dst_eid') AS peer_eid,
           round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, 2) AS amount_usd
    FROM iota.events
    WHERE package_id = '{USDT0_OFT_PACKAGE_ID}'
      AND type LIKE '%OFTSentEvent'
      AND toDate(timestamp) < toDate('{server_today_utc}')
    ORDER BY amount_usd DESC LIMIT 10
)
"""
        usdt0_largest_rows = _exec("usdt0_largest_transfers", usdt0_largest_sql, size=30)

        # 13.9 Swirl Daily Exchange Rates & Flows + Admin Events (~1,219 + 1,614 SU)
        swirl_all_pkgs = _entity_pkgs(entities_by_id, "swirl-v2") or [
            "0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c",
            "0xa4682f62428176133307b7f3f04c468b99d33a3dc6cf46efa266d9d3ee4aa933",
            "0xe7c1268b45053e57db0007c744138b4349597f8d36d6f0ad1296377f535dc6f4",
            "0xb8a3dd2c4754a15e656c2dbabbeb86afef51bfafba79d6fe52310754930ba918",
            "0x2b36d4f76396d34c509b839bffe1c4e27c48e20f3c9c3ed2187588651b613841",
            "0x315d2c4f5b1c408d6f8e3700218c1d83ab1a422bb83a4c99097d501271ec2427",
            "0xd282b91f8e6dc8ca5b381d22754d5423e9049851a0f6777240c3be2b3b2bb7a7",
            "0xb498bfb84a10de0449659e1f4b3e96d063c71f7faa40843dec55d05038b7dbab",
            "0xa38a034356187b52c603282198fc831f0f710e16a61b141986697372ef16b292",
        ]
        swirl_daily_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    countIf(type LIKE '%::native_pool::StakedEvent') AS stake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9, type LIKE '%::native_pool::StakedEvent'), 2) AS staked_iota,
    countIf(type LIKE '%::native_pool::UnstakedEvent') AS unstake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9, type LIKE '%::native_pool::UnstakedEvent'), 2) AS unstaked_iota,
    argMaxIf(1.0 / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'ratio'), '"'))) / 1e18, 0),
             timestamp, type LIKE '%::native_pool::RatioUpdatedEvent') AS rate_from_ratio_event,
    argMaxIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"')))
             / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"'))), 0),
             timestamp, type LIKE '%::native_pool::StakedEvent' AND toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"')) > 0) AS rate_from_stake
FROM iota.events
WHERE package_id IN ({_sql_hex_list(swirl_all_pkgs)})
  AND (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::UnstakedEvent' OR type LIKE '%::native_pool::RatioUpdatedEvent')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY day_utc
ORDER BY day_utc ASC
"""
        swirl_daily_rows = _exec("swirl_daily_rates_flows", swirl_daily_sql, size=1000)

        swirl_admin_sql = f"""
SELECT
    toString(timestamp) AS ts_utc,
    digest,
    type,
    fields
FROM iota.events
WHERE package_id IN ({_sql_hex_list(swirl_all_pkgs)})
  AND (
      type LIKE '%::ownership::OperatorCapTransferred'
      OR type LIKE '%::native_pool::PausedEvent'
      OR type LIKE '%::native_pool::BaseRewardFeeChangedEvent'
      OR type LIKE '%::native_pool::FeeCollectedEvent'
  )
  AND toDate(timestamp) < toDate('{server_today_utc}')
ORDER BY timestamp ASC
"""
        swirl_admin_rows = _exec("swirl_admin_events", swirl_admin_sql, size=100)

        # 13.10 TokenLabs vIOTA Daily Exchange Rates & Flows (~610 SU) + Idunn/Baldur Events (~208 SU)
        tokenlabs_core_pkgs = [
            "0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd",
            "0x6ab984dfae09bbef27551765622a85f461e0b46629eee60807b6e5399c0f7f0f",
        ]
        tokenlabs_daily_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    countIf(type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent') AS stake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9,
                type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent'), 2) AS staked_iota,
    countIf(type LIKE '%::native_pool::UnstakedEvent') AS unstake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"'))) / 1e9,
                type LIKE '%::native_pool::UnstakedEvent'), 2) AS unstaked_iota,
    argMaxIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota_amount'), '"')))
             / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"'))), 0),
             timestamp,
             (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent')
               AND toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'cert_amount'), '"')) > 0) AS rate_iota_per_viota
FROM iota.events
WHERE package_id IN ({_sql_hex_list(tokenlabs_core_pkgs)})
  AND (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent' OR type LIKE '%::native_pool::UnstakedEvent')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY day_utc
ORDER BY day_utc ASC
"""
        tokenlabs_daily_rows = _exec("tokenlabs_daily_rates_flows", tokenlabs_daily_sql, size=1000)

        idunn_baldur_pkgs = list(
            dict.fromkeys(
                _entity_pkgs(entities_by_id, "idunn-staking")
                + [
                    IDUNN_CORE_PACKAGE_ID,
                    IDUNN_RULES_V1_PACKAGE_ID,
                    IDUNN_RULES_PACKAGE_ID,
                    BALDUR_PACKAGE_ID,
                    BALDUR_RULES_PACKAGE_ID,
                ]
            )
        )
        idunn_baldur_ev_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    if(
        startsWith(type, '{BALDUR_PACKAGE_ID}::')
        OR package_id IN ('{BALDUR_PACKAGE_ID}', '{BALDUR_RULES_PACKAGE_ID}'),
        'baldur',
        'idunn'
    ) AS pool_key,
    countIf(type LIKE '%::Deposited') AS deposit_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota'), '"'))) / 1e9, type LIKE '%::Deposited'), 4) AS staked_iota,
    countIf(type LIKE '%::Withdrawn' OR type LIKE '%::Exited') AS unstake_txs,
    round(sumIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota'), '"'))) / 1e9, type LIKE '%::Withdrawn' OR type LIKE '%::Exited'), 4) AS unstaked_iota,
    countIf(type LIKE '%::RateUpdated') AS rate_events,
    argMaxIf(
        toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'total_iota'), '"')))
        / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'total_supply'), '"'))), 0),
        timestamp,
        type LIKE '%::RateUpdated'
    ) AS rate_from_event,
    argMaxIf(
        toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'iota'), '"')))
        / nullIf(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, if(
            startsWith(type, '{BALDUR_PACKAGE_ID}::')
            OR package_id IN ('{BALDUR_PACKAGE_ID}', '{BALDUR_RULES_PACKAGE_ID}'),
            'baldur',
            'idunn'
        )), '"'))), 0),
        timestamp,
        type LIKE '%::Deposited'
    ) AS rate_from_deposit,
    countIf(type LIKE '%::ValidatorChanged') AS validator_changed_events,
    countIf(type LIKE '%::StakingRequestEvent') AS staking_req_events,
    countIf(type LIKE '%::UnstakingRequestEvent') AS unstaking_req_events,
    count() AS total_events
FROM iota.events
WHERE timestamp >= toDateTime('2026-11-28 00:00:00')
  AND toDate(timestamp) < toDate('{server_today_utc}')
  AND (
      startsWith(type, '{IDUNN_CORE_PACKAGE_ID}::idunn::')
      OR startsWith(type, '{BALDUR_PACKAGE_ID}::baldur::')
      OR package_id IN ({_sql_hex_list(idunn_baldur_pkgs)})
  )
GROUP BY day_utc, pool_key
ORDER BY day_utc ASC, pool_key ASC
"""
        idunn_baldur_ev_rows = _exec("idunn_baldur_events", idunn_baldur_ev_sql, size=200)

        # 13.11 Gas Fee Percentiles (30D/90D/180D + 27-week 180D curve, ~7,045 + 6,853 SU)
        gas_pct_win_sql = f"""
SELECT
    w AS window_name,
    count() AS ptb_tx,
    countIf(is_organic) AS organic_tx,
    round(quantile(0.50)(comp_iota), 6) AS all_comp_p50,
    round(quantile(0.75)(comp_iota), 6) AS all_comp_p75,
    round(quantile(0.95)(comp_iota), 6) AS all_comp_p95,
    round(quantile(0.99)(comp_iota), 6) AS all_comp_p99,
    round(quantile(0.50)(net_iota), 6) AS all_net_p50,
    round(quantile(0.75)(net_iota), 6) AS all_net_p75,
    round(quantile(0.95)(net_iota), 6) AS all_net_p95,
    round(quantile(0.99)(net_iota), 6) AS all_net_p99,
    round(quantileIf(0.50)(comp_iota, is_organic), 6) AS org_comp_p50,
    round(quantileIf(0.75)(comp_iota, is_organic), 6) AS org_comp_p75,
    round(quantileIf(0.95)(comp_iota, is_organic), 6) AS org_comp_p95,
    round(quantileIf(0.99)(comp_iota, is_organic), 6) AS org_comp_p99,
    round(quantileIf(0.50)(net_iota, is_organic), 6) AS org_net_p50,
    round(quantileIf(0.75)(net_iota, is_organic), 6) AS org_net_p75,
    round(quantileIf(0.95)(net_iota, is_organic), 6) AS org_net_p95,
    round(quantileIf(0.99)(net_iota, is_organic), 6) AS org_net_p99
FROM (
    SELECT
        gas_used_computation_cost / 1e9 AS comp_iota,
        (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9 AS net_iota,
        NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}]) AS is_organic,
        arrayJoin(arrayFilter(x -> x != '', [
            if(toDate(timestamp) >= toDate('{cutoff_30d_start}'), '30d', ''),
            if(toDate(timestamp) >= toDate('{cutoff_90d_start}'), '90d', ''),
            '180d'
        ])) AS w
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('{cutoff_180d_start}')
      AND toDate(timestamp) < toDate('{server_today_utc}')
)
GROUP BY w
ORDER BY ptb_tx ASC
"""
        gas_pct_win_rows = _exec("gas_percentiles_windows_180d", gas_pct_win_sql, size=10)

        gas_pct_weekly_sql = f"""
SELECT
    toString(toStartOfWeek(toDate(timestamp), 1)) AS week_start_utc,
    count() AS ptb_tx,
    countIf(NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])) AS organic_tx,
    round(quantile(0.50)(gas_used_computation_cost / 1e9), 6) AS all_comp_p50,
    round(quantile(0.75)(gas_used_computation_cost / 1e9), 6) AS all_comp_p75,
    round(quantile(0.95)(gas_used_computation_cost / 1e9), 6) AS all_comp_p95,
    round(quantile(0.99)(gas_used_computation_cost / 1e9), 6) AS all_comp_p99,
    round(quantileIf(0.50)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_comp_p50,
    round(quantileIf(0.75)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_comp_p75,
    round(quantileIf(0.95)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_comp_p95,
    round(quantileIf(0.99)(gas_used_computation_cost / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_comp_p99,
    round(quantile(0.50)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 6) AS all_net_p50,
    round(quantile(0.95)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 6) AS all_net_p95,
    round(quantile(0.99)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9), 6) AS all_net_p99,
    round(quantileIf(0.50)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_net_p50,
    round(quantileIf(0.95)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_net_p95,
    round(quantileIf(0.99)((toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NOT hasAny(move_calls.package, [{_sql_hex_list(hft_pkgs)}])), 6) AS org_net_p99
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate('{cutoff_180d_start}')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY week_start_utc
ORDER BY week_start_utc ASC
"""
        gas_pct_weekly_rows = _exec("gas_percentiles_weekly_180d", gas_pct_weekly_sql, size=60)

        # 13.12 Top Gas-Station Sponsors (ALL / 90D / 30D, ~24,437 SU)
        top_sponsors_sql = f"""
SELECT
    gas_owner,
    count() AS tx_all,
    countIf(toDate(timestamp) >= toDate('{cutoff_90d_start}')) AS tx_90d,
    countIf(toDate(timestamp) >= toDate('{cutoff_30d_start}')) AS tx_30d,
    uniqExact(sender) AS unique_users_all,
    uniqExactIf(sender, toDate(timestamp) >= toDate('{cutoff_90d_start}')) AS unique_users_90d,
    uniqExactIf(sender, toDate(timestamp) >= toDate('{cutoff_30d_start}')) AS unique_users_30d,
    round(sum(toFloat64(gas_used_computation_cost)) / 1e9, 4) AS comp_gas_iota_all,
    round(sumIf(toFloat64(gas_used_computation_cost), toDate(timestamp) >= toDate('{cutoff_90d_start}')) / 1e9, 4) AS comp_gas_iota_90d,
    round(sumIf(toFloat64(gas_used_computation_cost), toDate(timestamp) >= toDate('{cutoff_30d_start}')) / 1e9, 4) AS comp_gas_iota_30d,
    round(sum(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate))) / 1e9, 4) AS net_gas_iota_all,
    round(sumIf(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)), toDate(timestamp) >= toDate('{cutoff_90d_start}')) / 1e9, 4) AS net_gas_iota_90d,
    round(sumIf(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)), toDate(timestamp) >= toDate('{cutoff_30d_start}')) / 1e9, 4) AS net_gas_iota_30d,
    topK(3)(move_calls.package[1]) AS top_pkgs,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.transactions
WHERE is_system_tx = 0
  AND sender != gas_owner
  AND toDate(timestamp) >= toDate('{GENESIS_DATE_UTC}')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY gas_owner
HAVING tx_all >= 5
ORDER BY tx_all DESC
LIMIT 60
"""
        top_sponsors_rows = _exec("top_gasless_sponsors_all", top_sponsors_sql, size=100)

        # 13.13 .iota (IOTA Names) Revenue, Auctions, Reconciliation & Secondary Check (~2,397 SU)
        names_pay_sql = f"""
SELECT
    JSONExtractBool(fields, 'is_renewal') AS is_renewal,
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    count() AS events,
    sum(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'years'), '"'))) AS total_years,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'base_amount'), '"')))) / 1e9, 4) AS base_iota,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'currency_amount'), '"')))) / 1e9, 4) AS paid_iota
FROM iota.events
WHERE package_id = '{IOTA_NAMES_PAYMENTS_PKG}'
  AND type LIKE '%::payment::TransactionEvent'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY is_renewal, month_utc
ORDER BY month_utc ASC, is_renewal ASC
"""
        names_pay_rows = _exec("iota_names_payments_monthly", names_pay_sql, size=100)

        names_auc_sql = f"""
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    count() AS auctions_finalized,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"')))) / 1e9, 4) AS total_winning_iota,
    round(quantile(0.50)(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"')))) / 1e9, 2) AS median_bid_iota,
    round(max(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"')))) / 1e9, 2) AS max_bid_iota
FROM iota.events
WHERE package_id = '{IOTA_NAMES_AUCTION_PKG}'
  AND type LIKE '%::auction::AuctionFinalizedEvent'
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY month_utc
ORDER BY month_utc ASC
"""
        names_auc_rows = _exec("iota_names_auctions_monthly", names_auc_sql, size=50)

        names_top_auc_sql = f"""
SELECT
    toString(timestamp) AS ts_utc,
    digest,
    JSONExtractRaw(fields, 'name') AS name_raw,
    round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'winning_bid'), '"'))) / 1e9, 2) AS winning_bid_iota,
    lower(JSONExtractString(fields, 'winner')) AS winner
FROM iota.events
WHERE package_id = '{IOTA_NAMES_AUCTION_PKG}'
  AND type LIKE '%::auction::AuctionFinalizedEvent'
  AND toDate(timestamp) < toDate('{server_today_utc}')
ORDER BY winning_bid_iota DESC
LIMIT 15
"""
        names_top_auc_rows = _exec("iota_names_top_auctions", names_top_auc_sql, size=20)

        names_tradeport_sql = f"""
SELECT toString(timestamp) AS ts_utc, digest, type, fields
FROM iota.events
WHERE package_id = '{IOTA_NAMES_TRADEPORT_BID_PKG}'
  AND (
      type LIKE '%NameRegistration%'
      OR fields LIKE '%NameRegistration%'
      OR fields LIKE '%{IOTA_NAMES_PACKAGE_ID}%'
  )
  AND toDate(timestamp) < toDate('{server_today_utc}')
ORDER BY timestamp ASC
"""
        names_tradeport_rows = _exec("iota_names_tradeport_bids", names_tradeport_sql, size=100)

        names_kiosk_sql = f"""
SELECT package_id, module, type, count() AS cnt,
       toString(min(timestamp)) AS first_ts, toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE toDate(timestamp) < toDate('{server_today_utc}')
  AND (type LIKE '%::kiosk::ItemPurchased%' OR type LIKE '%::kiosk::ItemListed%' OR type LIKE '%::kiosk::ItemDelisted%')
GROUP BY package_id, module, type
ORDER BY cnt DESC
LIMIT 30
"""
        names_kiosk_rows = _exec("iota_names_kiosk_sales", names_kiosk_sql, size=50)

        # 13.14 CEX Cold-Rotation Detector (>= 5M IOTA, 180D, all 27 tracked wallets, ~3,049 SU)
        cex_rot_legs_sql = f"""
SELECT
    digest,
    toString(min(timestamp)) AS ts_utc,
    owner_address AS from_cex,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
  AND owner_address IN ({_sql_hex_list(ww_cex_addrs)})
  AND toDate(timestamp) >= toDate('{cutoff_180d_start}')
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY digest, from_cex
HAVING delta_iota <= -5000000
ORDER BY ts_utc DESC
"""
        cex_rot_legs_rows = _exec("cex_cold_rotations_legs", cex_rot_legs_sql, size=500)

        cex_rot_digests = sorted(
            {str(r.get("digest") or "") for r in cex_rot_legs_rows if r.get("digest")}
        )
        cex_rot_cp_rows: list[dict[str, Any]] = []
        if cex_rot_digests:
            # Query in safe batches of <= 250 digests
            for b_idx in range(0, len(cex_rot_digests), 250):
                dig_batch = cex_rot_digests[b_idx : b_idx + 250]
                dig_sql_list = ", ".join(f"'{d}'" for d in dig_batch)
                cex_rot_cp_sql = f"""
SELECT
    digest,
    owner_address,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
  AND digest IN ({dig_sql_list})
GROUP BY digest, owner_address
HAVING abs(delta_iota) >= 100
ORDER BY digest, delta_iota ASC
"""
                cex_rot_cp_rows.extend(
                    _exec(f"cex_cold_rotations_cp_{b_idx // 250 + 1}", cex_rot_cp_sql, size=2000)
                )

        cex_wallet_set_norm = {normalize_addr(a) for a in ww_cex_addrs}
        ext_target_addrs: list[str] = sorted(
            {
                normalize_addr(r.get("owner_address"))
                for r in cex_rot_cp_rows
                if float(r.get("delta_iota") or 0.0) >= 5_000_000.0
                and normalize_addr(r.get("owner_address")) not in cex_wallet_set_norm
            }
        )
        cex_rot_ext_rows: list[dict[str, Any]] = []
        if ext_target_addrs:
            cex_rot_ext_sql = f"""
SELECT
    owner_address,
    uniqExact(digest) AS tx_count,
    toString(min(timestamp)) AS first_seen_utc,
    toString(max(timestamp)) AS last_seen_utc,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 2) AS net_liquid_iota,
    round(sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))), coalesce(amount_number, toInt256OrZero(amount)) > 0) / 1e9, 2) AS total_in_iota,
    round(sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))), coalesce(amount_number, toInt256OrZero(amount)) < 0) / 1e9, 2) AS total_out_iota
FROM iota.balance_changes
WHERE coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
  AND owner_address IN ({_sql_hex_list(ext_target_addrs)})
  AND toDate(timestamp) < toDate('{server_today_utc}')
GROUP BY owner_address
"""
            cex_rot_ext_rows = _exec("cex_cold_rotations_ext_profiles", cex_rot_ext_sql, size=100)

        wave4_enrichment = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "partial_today_excluded_utc": server_today_utc,
            "cutoff_30d_start": cutoff_30d_start,
            "cutoff_90d_start": cutoff_90d_start,
            "cutoff_180d_start": cutoff_180d_start,
            "rm_trade_chunk_rows": rm_trade_chunk_rows,
            "rm_accounts_rows": rm_accounts_rows,
            "rm_key_calls_rows": rm_key_calls_rows,
            "rm_sec_summary_rows": rm_sec_summary_rows,
            "pools_weekly_rows": pools_weekly_rows,
            "vusd_peg_daily_rows": vusd_peg_daily_rows,
            "usdt0_bridgers_rows": usdt0_bridgers_rows,
            "usdt0_largest_rows": usdt0_largest_rows,
            "swirl_daily_rows": swirl_daily_rows,
            "swirl_admin_rows": swirl_admin_rows,
            "tokenlabs_daily_rows": tokenlabs_daily_rows,
            "idunn_baldur_ev_rows": idunn_baldur_ev_rows,
            "gas_pct_win_rows": gas_pct_win_rows,
            "gas_pct_weekly_rows": gas_pct_weekly_rows,
            "top_sponsors_rows": top_sponsors_rows,
            "names_pay_rows": names_pay_rows,
            "names_auc_rows": names_auc_rows,
            "names_top_auc_rows": names_top_auc_rows,
            "names_tradeport_rows": names_tradeport_rows,
            "names_kiosk_rows": names_kiosk_rows,
            "cex_rot_legs_rows": cex_rot_legs_rows,
            "cex_rot_cp_rows": cex_rot_cp_rows,
            "cex_rot_ext_rows": cex_rot_ext_rows,
            "cex_wallet_to_entity": {normalize_addr(a): eid for eid, a in cex_rows_cfg},
            "all_registered_pkgs_meta": all_registered_pkgs_meta,
        }

        # ------------------------------------------------------------------
        # Query 14 (Wave 5 Phase A): Stacked Shared-Rail Frameworks (180D) +
        # Residual Peak Drivers (~1.5k SU) + Daily Gas Burn by Protocol (0 SU)
        # ------------------------------------------------------------------
        fw_5_ids = ("iota-notarization", "iota-identity", "wot-id", "iota-audit-trails", "iota-hierarchies")
        da_by_day = {str(r["d"]): r for r in daily_activity_all}

        fw_full_rail: dict[str, list[int]] = {fid: [] for fid in fw_5_ids}
        fw_full_rail_gas: dict[str, list[int | float]] = {fid: [] for fid in fw_5_ids}
        fw_residual_only: dict[str, list[int]] = {fid: [] for fid in fw_5_ids}
        fw_residual_gas: dict[str, list[int | float]] = {fid: [] for fid in fw_5_ids}
        fw_macro_tx: list[int] = []
        fw_macro_gas: list[int | float] = []
        sr_rw_ids = [str(sr_e["id"]) for sr_e in shared_rail_entities if sr_e.get("entity_group") == "real_world_project"]

        for d_str in daily_series_dates_180d:
            da_r = da_by_day.get(d_str) or {}
            fw_macro_tx.append(int(da_r.get("fw") or 0))
            fw_macro_gas.append(compact_num(da_r.get("fw_g") or 0.0, 4))
            for fid in fw_5_ids:
                ftx = int((entity_daily_tx.get(fid) or {}).get(d_str, 0))
                fgas = float((entity_daily_gas.get(fid) or {}).get(d_str, 0.0))
                fw_full_rail[fid].append(ftx)
                fw_full_rail_gas[fid].append(compact_num(fgas, 4))
                if fid == "wot-id":
                    fw_residual_only[fid].append(ftx)
                    fw_residual_gas[fid].append(compact_num(fgas, 4))
                else:
                    attr_tx = sum(
                        int(((shared_rail_fw_daily_tx.get(sr_id) or {}).get(fid) or {}).get(d_str, 0))
                        for sr_id in sr_rw_ids
                    )
                    attr_gas = sum(
                        float(((shared_rail_fw_daily_gas.get(sr_id) or {}).get(fid) or {}).get(d_str, 0.0))
                        for sr_id in sr_rw_ids
                    )
                    fw_residual_only[fid].append(max(0, ftx - attr_tx))
                    fw_residual_gas[fid].append(compact_num(max(0.0, fgas - attr_gas), 4))

        # Top 5 residual framework peak days in trailing 60D -> targeted driver query (~1.5k SU)
        recent_fw_days = sorted(
            [
                (int(da_by_day.get(d, {}).get("fw") or 0), d)
                for d in daily_series_dates_180d[-60:]
                if int(da_by_day.get(d, {}).get("fw") or 0) > 0
            ],
            reverse=True,
        )[:5]
        peak_fw_day_list = sorted([d for _, d in recent_fw_days])
        fw_peak_drivers_out: list[dict[str, Any]] = []
        if peak_fw_day_list:
            fw_wot_pkgs = _entity_pkgs(entities_by_id, "wot-id")
            fw_notar_pkgs = _entity_pkgs(entities_by_id, "iota-notarization")
            fw_ident_pkgs = _entity_pkgs(entities_by_id, "iota-identity")
            fw_audit_pkgs = _entity_pkgs(entities_by_id, "iota-audit-trails")
            fw_hier_pkgs = _entity_pkgs(entities_by_id, "iota-hierarchies")
            fw_case_parts: list[str] = []
            for fid_k, p_k in (
                ("wot-id", fw_wot_pkgs),
                ("iota-notarization", fw_notar_pkgs),
                ("iota-identity", fw_ident_pkgs),
                ("iota-audit-trails", fw_audit_pkgs),
                ("iota-hierarchies", fw_hier_pkgs),
            ):
                if p_k:
                    fw_case_parts.append(f"hasAny(move_calls.package, [{_sql_hex_list(p_k)}]), '{fid_k}'")
            peak_days_sql = ", ".join(f"toDate('{d}')" for d in peak_fw_day_list)
            fw_peak_sql = f"""
SELECT
    toString(toDate(timestamp)) AS day_utc,
    multiIf({", ".join(fw_case_parts)}, 'other') AS framework_id,
    sender,
    gas_owner,
    if(
        empty(arrayFilter(p -> p NOT IN (
            '0x1','0x2','0x3','0x107a',
            '0x0000000000000000000000000000000000000000000000000000000000000001',
            '0x0000000000000000000000000000000000000000000000000000000000000002',
            '0x0000000000000000000000000000000000000000000000000000000000000003',
            '0x000000000000000000000000000000000000000000000000000000000000107a'
        ), move_calls.package)),
        '',
        arrayElement(arrayFilter(p -> p NOT IN (
            '0x1','0x2','0x3','0x107a',
            '0x0000000000000000000000000000000000000000000000000000000000000001',
            '0x0000000000000000000000000000000000000000000000000000000000000002',
            '0x0000000000000000000000000000000000000000000000000000000000000003',
            '0x000000000000000000000000000000000000000000000000000000000000107a'
        ), move_calls.package), 1)
    ) AS top_pkg,
    count() AS tx_count,
    round(sum(gas_used_computation_cost) / 1e9, 4) AS gas_iota
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) IN ({peak_days_sql})
  AND NOT hasAny(move_calls.package, [{hft_sql_list}])
  AND NOT ({rwp_bucket_expr})
  AND hasAny(move_calls.package, [{_sql_hex_list(fw_pkgs)}])
GROUP BY day_utc, framework_id, sender, gas_owner, top_pkg
ORDER BY day_utc DESC, tx_count DESC
"""
            fw_peak_rows = _exec("framework_residual_peak_drivers", fw_peak_sql, size=200)
            by_peak_day: dict[str, list[dict[str, Any]]] = defaultdict(list)
            for fpr in fw_peak_rows:
                by_peak_day[str(fpr.get("day_utc") or "")].append(fpr)

            fw_name_map = {
                "wot-id": "WoT-ID",
                "iota-notarization": "IOTA Notarization",
                "iota-identity": "IOTA Identity",
                "iota-audit-trails": "IOTA Audit Trails",
                "iota-hierarchies": "IOTA Hierarchies",
            }
            for tot_d, d_u in recent_fw_days:
                day_rows = by_peak_day.get(d_u) or []
                day_gas = float((da_by_day.get(d_u) or {}).get("fw_g") or 0.0)
                # Aggregate drivers by (framework_id, driver_key)
                drv_acc: dict[tuple[str, str], dict[str, Any]] = {}
                for dr_f in day_rows:
                    fid_r = str(dr_f.get("framework_id") or "other")
                    snd = normalize_addr(dr_f.get("sender"))
                    g_own = normalize_addr(dr_f.get("gas_owner"))
                    tp = normalize_addr(dr_f.get("top_pkg"))
                    txc = int(dr_f.get("tx_count") or 0)
                    g_i = float(dr_f.get("gas_iota") or 0.0)
                    if fid_r == "wot-id":
                        d_key = "wot-id"
                        d_name = "WoT-ID (Sponsored Decentralized Identity)" if g_own != snd else "WoT-ID"
                        pkg_or_id = tp or "wot-id"
                    else:
                        d_key = f"{fid_r}:{snd}"
                        d_name = f"Unattributed {fw_name_map.get(fid_r, fid_r)} ({snd[:10]}...)"
                        pkg_or_id = snd
                    b = drv_acc.setdefault(
                        (fid_r, d_key),
                        {"name": d_name, "pkg_or_id": pkg_or_id, "framework_id": fid_r, "tx": 0, "gas_iota": 0.0},
                    )
                    b["tx"] += txc
                    b["gas_iota"] += g_i
                top_drvs = sorted(drv_acc.values(), key=lambda x: x["tx"], reverse=True)[:4]
                for td in top_drvs:
                    td["gas_iota"] = compact_num(td["gas_iota"], 4)
                    td["share_pct"] = round((td["tx"] / tot_d) * 100.0, 2) if tot_d > 0 else 0.0
                fw_peak_drivers_out.append(
                    {
                        "d": d_u,
                        "total_tx": tot_d,
                        "gas_iota": compact_num(day_gas, 4),
                        "drivers": top_drvs,
                    }
                )

        framework_daily_stacked = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "dates_utc": daily_series_dates_180d,
            "full_rail": fw_full_rail,
            "full_rail_gas": fw_full_rail_gas,
            "residual_only": fw_residual_only,
            "residual_gas": fw_residual_gas,
            "macro_fw_tx": fw_macro_tx,
            "macro_fw_gas": fw_macro_gas,
            "top_tenant_attribution_note": (
                "Full-rail arrays show total throughput on each IOTA Foundation framework (including verified tenants: "
                "TuringCerts v2, TWIN Era 2, IOTA Trade Finance, Orobo, IncucaiID, Siemens/ifak, Seedlot, GreenQubyte). "
                "Residual-only arrays subtract verified tenant shared-rail TXs & gas to reconcile with Overview daily_activity_all.fw / fw_g "
                "(minor single-digit differences occur only when an unattributed PTB invokes two frameworks in one atomic transaction)."
            ),
            "peak_drivers": fw_peak_drivers_out,
        }

        # Compact Daily Gas Burn by Protocol across 180 complete UTC days (0 extra SU!)
        def _top5_gas_bucket(egroup: str, macro_gas_key: str | None = None) -> tuple[dict[str, list[int | float]], dict[str, str]]:
            cands: list[tuple[float, str, str]] = []
            for ent in onchain_entities:
                if ent.get("entity_group") != egroup:
                    continue
                eid = str(ent["id"])
                gmap = entity_daily_gas.get(eid) or {}
                g180 = sum(float(gmap.get(d, 0.0)) for d in daily_series_dates_180d)
                if g180 > 0:
                    cands.append((g180, eid, str(ent["name"])))
            cands.sort(reverse=True)
            top5 = cands[:5]
            rest = cands[5:]
            out_map: dict[str, list[int | float]] = {}
            lbl_map: dict[str, str] = {}
            for _, eid, ename in top5:
                gmap = entity_daily_gas.get(eid) or {}
                out_map[eid] = [compact_num(float(gmap.get(d, 0.0)), 4) for d in daily_series_dates_180d]
                lbl_map[eid] = ename
            other_arr: list[int | float] = []
            for idx_d, d in enumerate(daily_series_dates_180d):
                top_s = sum(float(out_map[eid][idx_d]) for _, eid, _ in top5)
                if macro_gas_key:
                    macro_g = float((da_by_day.get(d) or {}).get(macro_gas_key) or 0.0)
                    rem_g = max(0.0, macro_g - top_s)
                else:
                    rem_g = sum(float((entity_daily_gas.get(eid) or {}).get(d, 0.0)) for _, eid, _ in rest)
                other_arr.append(compact_num(rem_g, 4))
            out_map["other"] = other_arr
            lbl_map["other"] = (
                "Native Transfers, Staking & Other DeFi/Apps"
                if macro_gas_key == "defi_g"
                else "Other Real-World Projects"
            )
            return out_map, lbl_map

        rw_gas_stacked, rw_gas_labels = _top5_gas_bucket("real_world_project", macro_gas_key=None)
        defi_gas_stacked, defi_gas_labels = _top5_gas_bucket("defi_bridge_infra", macro_gas_key="defi_g")
        hft_ids = ("real-markets-primary", "pyth-lazer", "real-markets-secondary")
        hft_gas_stacked = {
            hid: [compact_num(float((entity_daily_gas.get(hid) or {}).get(d, 0.0)), 3) for d in daily_series_dates_180d]
            for hid in hft_ids
        }
        gas_entity_labels = {
            "real-markets-primary": "REAL Markets (Primary)",
            "pyth-lazer": "Pyth Lazer Oracle",
            "real-markets-secondary": "REAL Markets (Secondary)",
            "iota-notarization": "IOTA Notarization",
            "iota-identity": "IOTA Identity",
            "wot-id": "WoT-ID",
            "iota-audit-trails": "IOTA Audit Trails",
            "iota-hierarchies": "IOTA Hierarchies",
            **rw_gas_labels,
            **defi_gas_labels,
            "other": "Other / Native Transfers & Staking",
        }
        daily_gas_stacked_180d = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "dates_utc": daily_series_dates_180d,
            "entity_labels": gas_entity_labels,
            "bucket_other_labels": {
                "real_world": "Other Real-World Projects",
                "defi": "Native Transfers, Staking & Other DeFi/Apps",
            },
            "hft": hft_gas_stacked,
            "hft_non_exclusive_note": "Pyth Lazer is co-invoked inside REAL Markets PTBs; daily_activity_all.hft_g gives the deduplicated HFT gas total.",
            "defi_overlap_note": "Minor (<1%) multi-protocol overlap occurs when an atomic PTB invokes two top-5 DeFi protocols in one transaction; daily_activity_all.defi_g gives the exact deduplicated DeFi/Bridge/Native gas total.",
            "real_world": rw_gas_stacked,
            "frameworks_residual": fw_residual_gas,
            "frameworks_full": fw_full_rail_gas,
            "defi": defi_gas_stacked,
        }

        wave3_enrichment = {
            "as_of_complete_utc_day": last_complete_day_utc,
            "partial_today_excluded_utc": server_today_utc,
            "cutoff_30d_start": cutoff_30d_start,
            "cutoff_90d_start": cutoff_90d_start,
            "cutoff_180d_start": cutoff_180d_start,
            "sys_complete_by_day": sys_complete_by_day,
            "vusd_top10_rows": vusd_top10_rows,
            "pools_swaps_rows": pools_swaps_rows,
            "usdt0_oft_rows": usdt0_oft_rows,
            "defi_holders_rows": defi_holders_rows,
            "ibtc_status_rows": ibtc_status_rows,
            "names_ev_rows": names_ev_rows,
            "names_calls_rows": names_calls_rows,
            "emerging_rows": emerging_rows,
            "tx_econ_30d_rows": tx_econ_30d_rows,
            "monthly_pub_rows": monthly_pub_rows,
            "sender_cohort_raw": sender_cohort_raw,
            "daily_senders_rows": daily_senders_rows,
            "weekly_senders_13w_rows": weekly_senders_13w_rows,
            "organic_peak_day": peak_30d_day,
            "organic_peak_dau": peak_30d_organic,
            "organic_peak_driver_rows": organic_peak_driver_rows,
            "all_registered_pkgs_meta": all_registered_pkgs_meta,
            "radar_profiles": radar_profiles,
        }

        # ------------------------------------------------------------------
        # Wave 9 Lean Incremental Deep Sentio Collectors (<= ~50K SU cold,
        # fault-isolated per section: Human DAU/Cohorts/Destinations/Circadian,
        # Virtue Earn/Liquidations, TuringCerts Issuers, Storage Fund State Growth)
        # ------------------------------------------------------------------
        wave9_deep_sentio: dict[str, Any] | None = None
        try:
            mvl = _import_collector("macro_validators_live")
            wave9_deep_sentio = mvl.collect_wave9_deep_sentio(
                exec_sql_fn=_exec,
                server_today_utc=server_today_utc,
                last_complete_day_utc=last_complete_day_utc,
                entities_doc=entities_doc,
                cex_doc=cex_doc,
                pkg_index=pkg_index or {},
                active_validators=active_validators,
                spot_price_usd=spot_price_usd,
                iota_daily_closes=iota_daily_closes,
            )
            try:
                tll_mod = _import_collector("tokenlabs_live")
                if isinstance(wave9_deep_sentio, dict):
                    wave9_deep_sentio["tokenlabs_rollup"] = tll_mod.collect_tokenlabs_sentio_rollup(
                        exec_sql_fn=_exec,
                        server_today_utc=server_today_utc,
                    )
            except Exception as tl_exc:  # noqa: BLE001
                if isinstance(wave9_deep_sentio, dict):
                    wave9_deep_sentio.setdefault("errors", {})["tokenlabs_rollup"] = f"{type(tl_exc).__name__}: {str(tl_exc)[:180]}"
        except Exception as exc:  # noqa: BLE001
            wave9_deep_sentio = {"errors": {"collector": f"{type(exc).__name__}: {str(exc)[:200]}"}}

        return {
            "status": "ok",
            "sql_file": "pipeline/sentio_queries.sql",
            "source": {
                "provider": "Sentio ClickHouse SQL API",
                "endpoint": f"{client.base_url}/analytics/{owner}/{slug}/sql/execute",
                "project_owner": owner,
                "project_slug": slug,
                "dataset_prefix": "iota",
                "history_start_utc": GENESIS_DATE_UTC,
                "last_complete_utc_day": last_complete_day_utc,
                "partial_today_excluded_utc": server_today_utc,
                "unit": "IOTA",
                "total_runtime_cost_su": total_su,
                "query_stats": query_stats,
            },
            "partial_today_utc": {
                "date_utc": server_today_utc,
                "is_complete_utc_day": False,
                "activity": partial_today_activity,
                "cex_flows": cex_partial_today_rows,
            },
            "daily_activity_all_schema": {
                "d": "date_utc",
                "tot": "total_tx",
                "sys": "consensus_noise_tx",
                "ptb": "fee_paying_ptb_tx",
                "hft": "hft_fee_paying_tx",
                "hft_g": "hft_gas_burned_iota",
                "rwp": "real_world_projects_tx",
                "rwp_g": "real_world_projects_gas_iota",
                "fw": "iota_frameworks_tx",
                "fw_g": "iota_frameworks_gas_iota",
                "defi": "defi_bridge_native_tx",
                "defi_g": "defi_bridge_native_gas_iota",
                "spon": "sponsored_organic_tx",
                "gas": "total_gas_burned_iota",
            },
            "daily_activity_all": daily_activity_all,
            "daily_framework_breakdown_180d": daily_framework_breakdown_180d,
            "framework_daily_stacked": framework_daily_stacked,
            "daily_gas_stacked_180d": daily_gas_stacked_180d,
            "activity_windows": activity_windows,
            "coverage_summary": coverage_summary,
            "overview_bucket_breakdown": overview_bucket_breakdown,
            "fee_attribution": fee_attribution,
            "real_markets_forensics": real_markets_forensics,
            "whale_watcher": whale_watcher,
            "trending_unlabeled_packages": trending_unlabeled_packages,
            "deployer_watch_discoveries": deployer_watch_discoveries,
            "_jumbo_anchor_telemetry": jumbo_anchor_telemetry,
            "_dynamic_pkg_counts": {k: len(v) for k, v in dynamic_pkgs_by_eid.items()},
            "_wave3_enrichment": wave3_enrichment,
            "_wave4_enrichment": wave4_enrichment,
            "_wave9_deep_sentio": wave9_deep_sentio,
            "_storage_daily_deltas": {
                "complete_rows": storage_daily_deltas_complete,
                "partial_today_delta_iota": round(partial_today_storage_delta_iota, 4),
            },
            "_rm_vault_daily": {
                "complete_rows": rm_vault_complete_rows,
                "partial_today_primary_delta_usd": round(rm_partial_primary_delta, 6),
                "partial_today_secondary_delta_usd": round(rm_partial_secondary_delta, 6),
            },
            "_genesis_whale_deltas": genesis_whale_deltas,
            "_genesis_whale_dossiers": genesis_whale_dossiers_raw,
            "signal_vs_noise_30d": {
                "totals": totals_30d_legacy,
                "daily": legacy_30d_desc,
            },
            "entity_attribution": {
                "as_of_complete_utc_day": last_complete_day_utc,
                "partial_today_excluded_utc": server_today_utc,
                "note": (
                    "Individual Move package, deployer, and verified shared-rail attribution "
                    "(zero 'Other Real World' bucket). Hybrid & shared-rail projects expose explicit "
                    "dedicated_tx_all vs. shared_rail_tx_all breakdowns. On Overview macro buckets "
                    "(daily_activity_all), verified shared-rail project calls are placed in "
                    "real_world_projects and unattributed rail traffic remains in iota_frameworks "
                    "with zero double-counting."
                ),
                "total_fee_paying_ptb_30d": int(summary_30d_raw.get("total_ptb_tx") or 0),
                "total_unique_senders_30d": int(
                    summary_30d_raw.get("total_ptb_unique_senders") or 0
                ),
                "daily_series_window_days": len(daily_series_dates_180d),
                "daily_series_dates_utc": daily_series_dates_180d,
                "daily_series_format": "180 complete UTC days aligned 1:1 with daily_series_dates_utc (oldest to newest); empty array when tx_180d == 0.",
                "group_totals": group_totals,
                "real_world_projects": groups_out["real_world_project"],
                "iota_frameworks": groups_out["iota_framework"],
                "hft_fee_paying": groups_out["hft_fee_paying"],
                "defi_bridge_infra": groups_out["defi_bridge_infra"],
            },
            "protocol_attribution_30d": {
                "note": "Non-exclusive protocol touch counts across trailing 30 complete UTC days (zero 'Other Real World' bucket; Pyth Lazer is frequently co-invoked inside REAL Markets PTBs). Gas burned is in whole IOTA.",
                "as_of_complete_utc_day": last_complete_day_utc,
                "total_fee_paying_ptb_tx": int(summary_30d_raw.get("total_ptb_tx") or 0),
                "total_ptb_unique_senders": int(
                    summary_30d_raw.get("total_ptb_unique_senders") or 0
                ),
                "protocols": legacy_protocols,
            },
            "real_world_last_seen": real_world_last_seen,
            "salus_batch_publishes": {
                "deployer": salus_deployer,
                "deployers": salus_deployers,
                "dynamic_packages_tracked": len(salus_all_pkgs),
                "count_30d": len(salus_30d),
                "count_90d": len(salus_90d),
                "count_180d": len(salus_180d),
                "count_all_time": len(salus_rows),
                "last_publish_day_utc": salus_last_day,
                "last_publish_utc": salus_last_ts,
                "packages_30d": salus_30d,
                "recent_packages": salus_rows[:10],
            },
            "cex_flows": {
                "unit": "IOTA",
                "tracked_venues": named_flow_ids,
                "tracked_named_venues": named_flow_ids,
                "tracked_clusters": cluster_flow_ids,
                "tracked_all_ids": named_flow_ids + cluster_flow_ids,
                "excluded_addresses": excluded_addrs,
                "as_of_complete_utc_day": last_complete_day_utc,
                "partial_today_excluded_utc": server_today_utc,
                "accounting_rules": {
                    "exclude_internal_hot_cold_transfers": True,
                    "exclude_internal_per_entity_id": True,
                    "exclude_validator_staking_pools": True,
                    "tag_gas_sponsored_deposit_sweeps": True,
                    "complete_utc_days_only": True,
                    "separate_named_vs_unattributed_clusters": True,
                },
                "summary_14d": _aggregate_cex_window(
                    cex_complete_rows,
                    last_complete_day_utc,
                    14,
                    named_flow_ids,
                    cluster_flow_ids,
                ),
                "summary_30d": _aggregate_cex_window(
                    cex_complete_rows,
                    last_complete_day_utc,
                    30,
                    named_flow_ids,
                    cluster_flow_ids,
                ),
                "summary_90d": _aggregate_cex_window(
                    cex_complete_rows,
                    last_complete_day_utc,
                    90,
                    named_flow_ids,
                    cluster_flow_ids,
                ),
                "summary_180d": _aggregate_cex_window(
                    cex_complete_rows,
                    last_complete_day_utc,
                    180,
                    named_flow_ids,
                    cluster_flow_ids,
                ),
                "daily_cex_flows_schema": {
                    "d": "day_utc",
                    "ex": "exchange_id_or_cluster_id",
                    "grp": "group (named | cluster)",
                    "in": "inflow_iota",
                    "swp": "sweep_inflow_iota",
                    "out": "outflow_iota",
                    "net": "netflow_iota",
                    "in_n": "inflow_tx_count",
                    "out_n": "outflow_tx_count",
                    "excl_n": "excluded_internal_rebalance_tx_count",
                },
                "daily_cex_flows_all": cex_complete_compact,
                "daily_30d": cex_legacy_30d_desc,
                "partial_today_rows": cex_partial_today_rows,
            },
        }

    res = timed_call(source_status, "sentio_sql", _run)
    if res is None:
        if "error" in source_status.get("sentio_sql", {}):
            source_status["sentio_sql"]["error"] = redact_secret(
                str(source_status["sentio_sql"]["error"]), api_key
            )
        return {
            "status": "error",
            "sql_file": "pipeline/sentio_queries.sql",
            "note": source_status["sentio_sql"].get("error", "Sentio query failed."),
        }
    return res


def _compute_deflation_window(
    eps: list[dict[str, Any]],
    total_supply_iota: float,
    nom_apy_pct: float | None,
) -> dict[str, Any] | None:
    if not eps:
        return None
    sum_burn = sum(e["burn_iota"] for e in eps)
    sum_rewards = sum(e["rewards_iota"] for e in eps)
    sum_net = sum(e["net_issuance_iota"] for e in eps)
    avg_dur_sec = statistics.mean(e["duration_hours"] * 3600.0 for e in eps)
    epochs_per_year = (365.0 * 86400.0) / avg_dur_sec if avg_dur_sec > 0 else 365.0
    avg_net_iota = sum_net / len(eps)
    net_ann_infl_pct = (
        (avg_net_iota * epochs_per_year / total_supply_iota) * 100.0
        if total_supply_iota > 0
        else 0.0
    )
    real_yield_pct = (
        (((1.0 + nom_apy_pct / 100.0) / (1.0 + net_ann_infl_pct / 100.0)) - 1.0) * 100.0
        if nom_apy_pct is not None
        else None
    )
    return {
        "window_epochs": len(eps),
        "epoch_range": [eps[0]["epoch_id"], eps[-1]["epoch_id"]],
        "date_range_utc": [eps[0]["date_utc"], eps[-1]["date_utc"]],
        "total_burn_iota": round(sum_burn, 2),
        "total_rewards_iota": round(sum_rewards, 2),
        "total_net_issuance_iota": round(sum_net, 2),
        "avg_epoch_burn_iota": round(sum_burn / len(eps), 4),
        "avg_epoch_rewards_iota": round(sum_rewards / len(eps), 4),
        "avg_epoch_net_issuance_iota": round(avg_net_iota, 4),
        "burn_to_issuance_pct": round((sum_burn / sum_rewards) * 100.0, 4)
        if sum_rewards > 0
        else 0.0,
        "burn_multiplier_needed_for_deflation": round(sum_rewards / sum_burn, 2)
        if sum_burn > 0
        else None,
        "net_annualized_inflation_pct": round(net_ann_infl_pct, 4),
        "nominal_staking_apy_pct": round_or_none(nom_apy_pct, 4),
        "real_staking_yield_pct": round_or_none(real_yield_pct, 4),
        "real_yield_formula": "Fisher exact: ((1 + nominal_apy) / (1 + net_annualized_inflation) - 1) * 100",
    }


def _build_validator_decentralization_history(
    val_history: dict[str, Any] | None,
    staking_sd: dict[str, Any] | None,
    current_epoch: dict[str, Any] | None,
    partial_today_utc_str: str,
) -> dict[str, Any] | None:
    """Compute historical Nakamoto (33%/50%), Top-1/3/5/10 stake share & HHI across all epochs (0 SU)."""
    if not val_history and not staking_sd:
        return None

    def _conc_metrics(values: list[float]) -> tuple[float, float, float, float, float]:
        pos = sorted((float(v) for v in values if v and v > 0), reverse=True)
        tot = sum(pos)
        if tot <= 0:
            return 0.0, 0.0, 0.0, 0.0, 0.0
        t1 = (sum(pos[:1]) / tot) * 100.0
        t3 = (sum(pos[:3]) / tot) * 100.0
        t5 = (sum(pos[:5]) / tot) * 100.0
        t10 = (sum(pos[:10]) / tot) * 100.0
        hhi = sum(((v / tot) * 100.0) ** 2 for v in pos)
        return round(t1, 2), round(t3, 2), round(t5, 2), round(t10, 2), round(hhi, 2)

    epochs_series: list[dict[str, Any]] = []
    if val_history:
        vh_epochs = val_history.get("epochs") or []
        by_val = val_history.get("by_validator") or {}
        val_series_list = [v.get("series") or [] for v in by_val.values()]
        for idx, ep_row in enumerate(vh_epochs):
            d_str = str(ep_row.get("d") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            stakes = [
                float(ser[idx])
                for ser in val_series_list
                if idx < len(ser) and ser[idx] is not None and float(ser[idx]) > 0
            ]
            if not stakes:
                continue
            tot_stk = sum(stakes)
            t1, t3, t5, t10, hhi = _conc_metrics(stakes)
            epochs_series.append(
                {
                    "epoch": int(ep_row["e"]),
                    "date_utc": d_str,
                    "active_validators": len(stakes),
                    "total_stake_iota": compact_num(tot_stk, 2),
                    "nakamoto_stake": compute_nakamoto(stakes, 1.0 / 3.0),
                    "nakamoto_50_stake": compute_nakamoto(stakes, 0.5),
                    "nakamoto_vp": None,
                    "top1_stake_share_pct": t1,
                    "top3_stake_share_pct": t3,
                    "top5_stake_share_pct": t5,
                    "top10_stake_share_pct": t10,
                    "hhi": hhi,
                    "is_live_epoch": False,
                }
            )

    live_summary: dict[str, Any] | None = None
    if staking_sd and (staking_sd.get("validators") or []):
        live_vals = staking_sd.get("validators") or []
        live_stakes = [float(v.get("staked_iota") or 0.0) for v in live_vals if float(v.get("staked_iota") or 0.0) > 0]
        live_vps = [float(v.get("voting_power") or 0.0) for v in live_vals if float(v.get("voting_power") or 0.0) > 0]
        lt1, lt3, lt5, lt10, lhhi = _conc_metrics(live_stakes)
        _, _, lv_t5, _, _ = _conc_metrics(live_vps)
        top_v = live_vals[0] if live_vals else {}
        ep_start_utc = (current_epoch or {}).get("start_timestamp_utc") or ""
        live_summary = {
            "epoch": int((current_epoch or {}).get("epoch_id") or 0),
            "date_utc": ep_start_utc[:10] if ep_start_utc else partial_today_utc_str,
            "active_validators": len(live_vals),
            "total_stake_iota": compact_num(sum(live_stakes), 2),
            "nakamoto_stake": compute_nakamoto(live_stakes, 1.0 / 3.0),
            "nakamoto_50_stake": compute_nakamoto(live_stakes, 0.5),
            "nakamoto_vp": compute_nakamoto(live_vps, 1.0 / 3.0),
            "nakamoto_50_vp": compute_nakamoto(live_vps, 0.5),
            "top1_stake_share_pct": lt1,
            "top3_stake_share_pct": lt3,
            "top5_stake_share_pct": lt5,
            "top5_vp_share_pct": lv_t5,
            "top10_stake_share_pct": lt10,
            "hhi": lhhi,
            "top_validator_name": str(top_v.get("name") or ""),
            "top_validator_stake_iota": compact_num(top_v.get("staked_iota"), 2),
            "top_validator_stake_share_pct": round(float(top_v.get("stake_share_pct") or 0.0), 2),
            "top_validator_vp_share_pct": round(float(top_v.get("voting_power_share_pct") or 0.0), 2),
            "is_live_epoch": True,
        }

    return {
        "epochs_count": len(epochs_series),
        "first_epoch": epochs_series[0]["epoch"] if epochs_series else None,
        "latest_completed_epoch": epochs_series[-1]["epoch"] if epochs_series else None,
        "live_epoch": live_summary["epoch"] if live_summary else None,
        "complete_epochs_only_in_series": True,
        "unit": "IOTA",
        "methodology_note": (
            "Historical series covers completed epochs strictly prior to the incomplete current UTC day "
            "using GraphQL per-validator stakingPoolIotaBalance (Stake Nakamoto 33%/50%, Top-1/3/5/10 stake shares, "
            "and HHI on 0..10000 scale). Because historical GraphQL epochs omit capped votingPower, live_epoch_summary "
            "reports current RPC Voting-Power Nakamoto (reflecting the 10.00% voting-power cap per validator) separately."
        ),
        "live_epoch_summary": live_summary,
        "epochs": epochs_series,
    }


def _build_wave3_sections(
    wave3_raw: dict[str, Any] | None,
    sentio_data: dict[str, Any],
    rpc_data: dict[str, Any] | None,
    defi_direct_rpc: dict[str, Any] | None,
    pools_finance_nodes: list[dict[str, Any]] | None,
    llama_data: dict[str, Any] | None,
    ref_price_usd: float | None,
    btc_ref_price_usd: float | None,
    last_complete_day_utc_str: str,
    partial_today_utc_str: str,
    known_addr_labels_ref: dict[str, tuple[str, str]] | None = None,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None, dict[str, Any] | None, dict[str, Any]]:
    """Assemble top-level network_adoption, gas_sponsorship, defi_deep_dive + defi_and_bridges patches."""
    patches: dict[str, Any] = {}
    sh_ok = isinstance(sentio_data, dict) and sentio_data.get("status") == "ok" and isinstance(wave3_raw, dict)
    iota_px = float(ref_price_usd) if ref_price_usd is not None else 0.0
    btc_px = float(btc_ref_price_usd) if btc_ref_price_usd is not None else 0.0

    # --- 1. NETWORK ADOPTION ---
    network_adoption: dict[str, Any] | None = None
    gas_sponsorship: dict[str, Any] | None = None
    if sh_ok:
        sys_by_day: dict[str, dict[str, int]] = wave3_raw.get("sys_complete_by_day") or {}
        cutoff_30d_start = str(wave3_raw.get("cutoff_30d_start") or "")
        cutoff_90d_start = str(wave3_raw.get("cutoff_90d_start") or "")
        cutoff_180d_start = str(wave3_raw.get("cutoff_180d_start") or "")

        # 1A. Active & New Senders
        sc_raw = wave3_raw.get("sender_cohort_raw") or {}
        new_30_all = int(sc_raw.get("new_30d_all") or 0)
        new_30_ex = int(sc_raw.get("new_30d_excl_turingcerts") or 0)
        new_30_tc = max(0, new_30_all - new_30_ex)
        tc_share_30 = round((new_30_tc / new_30_all) * 100.0, 2) if new_30_all > 0 else 0.0
        new_90_all = int(sc_raw.get("new_90d_all") or 0)
        new_90_ex = int(sc_raw.get("new_90d_excl_turingcerts") or 0)
        tc_share_90 = (
            round((max(0, new_90_all - new_90_ex) / new_90_all) * 100.0, 2)
            if new_90_all > 0
            else 0.0
        )

        daily_senders_180d: list[dict[str, Any]] = []
        for r in wave3_raw.get("daily_senders_rows") or []:
            d_str = str(r.get("day_utc") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            n_all = int(r.get("new_senders_all") or 0)
            n_ex = int(r.get("new_senders_excl_turingcerts") or 0)
            org_ret = int(r.get("dau_organic_returning") or 0)
            org_new = int(r.get("dau_organic_new") or 0)
            org_tot = org_ret + org_new
            tc_d = int(r.get("dau_turingcerts") or 0)
            non_hft_d = int(r.get("dau_non_hft") or 0)
            daily_senders_180d.append(
                {
                    "d": d_str,
                    "dau_all_ptb": int(r.get("dau_all_ptb") or 0),
                    "dau_non_hft": non_hft_d,
                    "dau_excl_turingcerts": int(r.get("dau_excl_turingcerts") or 0),
                    "dau_organic_returning": org_ret,
                    "dau_organic_new": org_new,
                    "dau_organic_total": org_tot,
                    "dau_turingcerts": tc_d,
                    "new_all": n_all,
                    "new_excl_turingcerts": n_ex,
                    "new_turingcerts_only": max(0, n_all - n_ex),
                }
            )
        # Attach trailing 7-day rolling averages across full 180D series
        for i_d, dr in enumerate(daily_senders_180d):
            win7 = daily_senders_180d[max(0, i_d - 6) : i_d + 1]
            dr["ma7_organic"] = round(sum(x["dau_organic_total"] for x in win7) / len(win7), 1)
            dr["ma7_non_hft"] = round(sum(x["dau_non_hft"] for x in win7) / len(win7), 1)

        daily_senders_90d = [dr for dr in daily_senders_180d if dr["d"] >= cutoff_90d_start]
        daily_senders_30d = [
            {
                "d": dr["d"],
                "dau_all_ptb": dr["dau_all_ptb"],
                "dau_non_hft": dr["dau_non_hft"],
                "dau_excl_turingcerts": dr["dau_excl_turingcerts"],
                "dau_organic_returning": dr["dau_organic_returning"],
                "dau_organic_new": dr["dau_organic_new"],
                "dau_organic_total": dr["dau_organic_total"],
                "dau_turingcerts": dr["dau_turingcerts"],
                "ma7_organic": dr["ma7_organic"],
                "ma7_non_hft": dr["ma7_non_hft"],
                "new_all": dr["new_all"],
                "new_excl_turingcerts": dr["new_excl_turingcerts"],
                "new_turingcerts_only": dr["new_turingcerts_only"],
            }
            for dr in daily_senders_90d
            if dr["d"] >= cutoff_30d_start
        ]

        # Exact deduplicated 26-week & 13-week WAU series (complete UTC days only, partial-week safe)
        weekly_26w: list[dict[str, Any]] = []
        for wr in wave3_raw.get("weekly_senders_13w_rows") or []:
            wk_u = str(wr.get("week_utc") or "")
            if not wk_u or wk_u >= partial_today_utc_str:
                continue
            w_ret = int(wr.get("wau_organic_returning") or 0)
            w_new = int(wr.get("wau_organic_new") or 0)
            w_org = w_ret + w_new
            w_days = int(wr.get("days_covered") or 0)
            weekly_26w.append(
                {
                    "week_utc": wk_u,
                    "days": w_days,
                    "is_complete_week": w_days == 7,
                    "wau_organic": w_org,
                    "wau_organic_returning": w_ret,
                    "wau_organic_new": w_new,
                    "wau_non_hft": int(wr.get("wau_non_hft") or 0),
                    "wau_turingcerts": int(wr.get("wau_turingcerts") or 0),
                    "returning_share_pct": round((w_ret / w_org) * 100.0, 2) if w_org > 0 else 0.0,
                }
            )
        if cutoff_90d_start:
            dt_c90 = datetime.strptime(cutoff_90d_start, "%Y-%m-%d").date()
            c90_week_start = (dt_c90 - timedelta(days=dt_c90.weekday())).strftime("%Y-%m-%d")
            weekly_13w = [w for w in weekly_26w if w["week_utc"] >= c90_week_start]
        else:
            weekly_13w = weekly_26w[-13:]

        # Sustainable organic DAU summary
        last7_rows = daily_senders_90d[-7:] if len(daily_senders_90d) >= 7 else daily_senders_90d
        prior30_rows = daily_senders_90d[-37:-7] if len(daily_senders_90d) >= 37 else daily_senders_90d[:-len(last7_rows)]
        dau_7d_avg = round(sum(r["dau_organic_total"] for r in last7_rows) / len(last7_rows), 1) if last7_rows else 0.0
        dau_prior30_avg = round(sum(r["dau_organic_total"] for r in prior30_rows) / len(prior30_rows), 1) if prior30_rows else 0.0
        dau_30d_avg = round(sum(r["dau_organic_total"] for r in daily_senders_30d) / len(daily_senders_30d), 1) if daily_senders_30d else 0.0
        dau_trend_pct = round(((dau_7d_avg / dau_prior30_avg) - 1.0) * 100.0, 2) if dau_prior30_avg > 0 else 0.0
        sum_30_ret = sum(r["dau_organic_returning"] for r in daily_senders_30d)
        sum_30_org = sum(r["dau_organic_total"] for r in daily_senders_30d)
        summary_organic = {
            "dau_7d_avg": dau_7d_avg,
            "dau_prior_30d_avg": dau_prior30_avg,
            "dau_30d_avg": dau_30d_avg,
            "dau_trend_pct": dau_trend_pct,
            "returning_share_30d_pct": round((sum_30_ret / sum_30_org) * 100.0, 2) if sum_30_org > 0 else 0.0,
            "mau_organic_30d": int(sc_raw.get("mau_organic_30d") or 0),
            "mau_organic_90d": int(sc_raw.get("mau_organic_90d") or 0),
            "mau_organic_180d": int(sc_raw.get("mau_organic_180d") or 0),
            "turingcerts_30d_recipients": int(sc_raw.get("turingcerts_30d_recipients") or 0),
        }

        # Exact driver of the single largest organic DAU spike in trailing 30D
        organic_peak_event: dict[str, Any] | None = None
        pk_day = str(wave3_raw.get("organic_peak_day") or "")
        pk_dau = int(wave3_raw.get("organic_peak_dau") or 0)
        pk_rows = wave3_raw.get("organic_peak_driver_rows") or []
        reg_meta_w3 = wave3_raw.get("all_registered_pkgs_meta") or {}
        rad_prof_w3 = wave3_raw.get("radar_profiles") or {}
        if pk_day and pk_rows:
            top_pr = pk_rows[0]
            dp = str(top_pr.get("driver_pkg") or "").strip().lower()
            dw = int(top_pr.get("unique_wallets") or 0)
            dtx = int(top_pr.get("tx_count") or 0)
            dmods = [str(m) for m in (top_pr.get("top_modules") or []) if m]
            dfns = [str(f) for f in (top_pr.get("top_functions") or []) if f]
            if dp == "native_core_transfer_staking":
                if any(m == "timelock" for m in dmods) or any("unlock" in f for f in dfns):
                    dname = "Stardust Timelock / Vesting Unlocks (0x2::timelock::unlock)"
                    dnote = (
                        f"One-off Stardust vesting / timelocked NFT unlock wave "
                        f"({', '.join(dmods[:2]) or 'timelock'}: {', '.join(dfns[:2]) or 'unlock'}) "
                        f"drove {dw:,} unique wallets ({dtx:,} TXs) on {pk_day} — not sustained recurring app demand."
                    )
                else:
                    dname = "Native IOTA Transfers & Staking (0x2 / 0x3)"
                    dnote = "Broad native coin transfer / staking activity across core Move framework (0x2/0x3)."
            elif dp in reg_meta_w3:
                dname = str(reg_meta_w3[dp]["entity_name"])
                dnote = f"Registered entity package ({', '.join(dmods[:2]) or 'core'}) drove {dw:,} unique wallets ({dtx:,} TXs) on {pk_day}."
            elif dp in rad_prof_w3:
                dname = f"Unattributed Package ({dp[:10]}...)"
                dnote = str(rad_prof_w3[dp].get("profile_note") or "")
            else:
                dname = f"Unattributed Move Package ({dp[:10]}...)"
                dnote = f"Modules: {', '.join(dmods[:3]) or 'n/a'} · Functions: {', '.join(dfns[:3]) or 'n/a'} ({dtx:,} TXs across {dw:,} wallets)."
            sh_pct = round((dw / pk_dau) * 100.0, 2) if pk_dau > 0 else 0.0
            organic_peak_event = {
                "d": pk_day,
                "dau_organic": pk_dau,
                "top_driver_name": dname,
                "top_driver_pkg": dp,
                "top_driver_wallets": dw,
                "top_driver_txs": dtx,
                "share_of_day_pct": sh_pct,
                "top_modules": dmods,
                "top_functions": dfns,
                "note": dnote,
            }

        # Weekly rollup over daily_senders_30d (4-5 calendar ISO weeks)
        wk_acc: dict[str, dict[str, Any]] = {}
        for dr in daily_senders_30d:
            dt_d = datetime.strptime(dr["d"], "%Y-%m-%d").date()
            iso_y, iso_w, _ = dt_d.isocalendar()
            wk_key = f"{iso_y}-W{iso_w:02d}"
            b = wk_acc.setdefault(
                wk_key,
                {
                    "week": wk_key,
                    "start_d": dr["d"],
                    "end_d": dr["d"],
                    "days": 0,
                    "dau_all_sum": 0,
                    "dau_non_hft_sum": 0,
                    "dau_excl_tc_sum": 0,
                    "new_all": 0,
                    "new_excl_turingcerts": 0,
                    "new_turingcerts_only": 0,
                },
            )
            b["end_d"] = dr["d"]
            b["days"] += 1
            b["dau_all_sum"] += dr["dau_all_ptb"]
            b["dau_non_hft_sum"] += dr["dau_non_hft"]
            b["dau_excl_tc_sum"] += dr["dau_excl_turingcerts"]
            b["new_all"] += dr["new_all"]
            b["new_excl_turingcerts"] += dr["new_excl_turingcerts"]
            b["new_turingcerts_only"] += dr["new_turingcerts_only"]
        weekly_senders_30d = [
            {
                "week": b["week"],
                "date_range_utc": [b["start_d"], b["end_d"]],
                "days": b["days"],
                "avg_dau_all_ptb": round(b["dau_all_sum"] / b["days"], 1),
                "avg_dau_non_hft": round(b["dau_non_hft_sum"] / b["days"], 1),
                "avg_dau_excl_turingcerts": round(b["dau_excl_tc_sum"] / b["days"], 1),
                "new_all": b["new_all"],
                "new_excl_turingcerts": b["new_excl_turingcerts"],
                "new_turingcerts_only": b["new_turingcerts_only"],
            }
            for b in wk_acc.values()
        ]

        # 1B. Monthly Move Package Deployments
        monthly_pubs: list[dict[str, Any]] = []
        tot_pub_txs = tot_pkgs_pub = tot_salus_pub = tot_succ_pub = 0
        peak_m_utc = ""
        peak_m_pkgs = -1
        peak_dep_m = ""
        peak_dep_cnt = -1
        for mr in wave3_raw.get("monthly_pub_rows") or []:
            m_utc = str(mr.get("month_utc") or "")
            if not m_utc:
                continue
            ptx = int(mr.get("publish_txs") or 0)
            ppkg = int(mr.get("packages_published") or 0)
            udep = int(mr.get("unique_deployers") or 0)
            spub = int(mr.get("success_publish_txs") or 0)
            salp = int(mr.get("salus_batch_publishes") or 0)
            non_sal = max(0, ptx - salp)
            tot_pub_txs += ptx
            tot_pkgs_pub += ppkg
            tot_salus_pub += salp
            tot_succ_pub += spub
            if ppkg > peak_m_pkgs:
                peak_m_pkgs = ppkg
                peak_m_utc = m_utc
            if udep > peak_dep_cnt:
                peak_dep_cnt = udep
                peak_dep_m = m_utc
            monthly_pubs.append(
                {
                    "month_utc": m_utc,
                    "publish_txs": ptx,
                    "packages_published": ppkg,
                    "non_salus_publishes": non_sal,
                    "salus_batch_publishes": salp,
                    "unique_deployers": udep,
                    "success_publish_txs": spub,
                    "success_rate_pct": round((spub / ptx) * 100.0, 2) if ptx > 0 else 0.0,
                }
            )

        # 1C. TX Economics (30D / 90D / 180D & ALL-TIME)
        econ_daily_180d: list[dict[str, Any]] = []

        def _safe_float(val: Any) -> float:
            try:
                f = float(val)
                return f if math.isfinite(f) else 0.0
            except (ValueError, TypeError):
                return 0.0

        for er in wave3_raw.get("tx_econ_30d_rows") or []:
            d_str = str(er.get("day_utc") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            tt = int(er.get("total_tx") or 0)
            pt = int(er.get("ptb_tx") or 0)
            st = int(er.get("ptb_success_tx") or 0)
            gt = int(er.get("gasless_ptb_tx") or 0)
            mc = round(_safe_float(er.get("median_comp_gas_iota")), 6)
            p95c = round(_safe_float(er.get("p95_comp_gas_iota")), 6)
            mn = round(_safe_float(er.get("median_net_gas_iota")), 6)
            p95n = round(_safe_float(er.get("p95_net_gas_iota")), 6)
            econ_daily_180d.append(
                {
                    "d": d_str,
                    "total_tx": tt,
                    "ptb_tx": pt,
                    "ptb_success_tx": st,
                    "ptb_success_rate_pct": round((st / pt) * 100.0, 2) if pt > 0 else 0.0,
                    "gasless_ptb_tx": gt,
                    "gasless_ptb_pct": round((gt / pt) * 100.0, 2) if pt > 0 else 0.0,
                    "total_tps": round(tt / 86400.0, 2),
                    "ptb_tps": round(pt / 86400.0, 2),
                    "median_comp_gas_iota": mc,
                    "p95_comp_gas_iota": p95c,
                    "median_net_gas_iota": mn,
                    "p95_net_gas_iota": p95n,
                }
            )

        econ_daily_30d = [r for r in econ_daily_180d if r["d"] >= cutoff_30d_start]

        def _agg_econ_window(rows_sub: list[dict[str, Any]]) -> dict[str, Any]:
            days_n = len(rows_sub)
            tot_tx = sum(r["total_tx"] for r in rows_sub)
            ptb_tx = sum(r["ptb_tx"] for r in rows_sub)
            succ_tx = sum(r["ptb_success_tx"] for r in rows_sub)
            gl_tx = sum(r["gasless_ptb_tx"] for r in rows_sub)
            pk_tot = max(rows_sub, key=lambda x: x["total_tx"]) if rows_sub else None
            pk_ptb = max(rows_sub, key=lambda x: x["ptb_tx"]) if rows_sub else None
            mc_v = [r["median_comp_gas_iota"] for r in rows_sub if r["ptb_tx"] > 0]
            p95c_v = [r["p95_comp_gas_iota"] for r in rows_sub if r["ptb_tx"] > 0]
            mn_v = [r["median_net_gas_iota"] for r in rows_sub if r["ptb_tx"] > 0]
            p95n_v = [r["p95_net_gas_iota"] for r in rows_sub if r["ptb_tx"] > 0]
            med_c = round(statistics.median(mc_v), 6) if mc_v else 0.0
            p95_c = round(max(p95c_v), 6) if p95c_v else 0.0
            med_n = round(statistics.median(mn_v), 6) if mn_v else 0.0
            p95_n = round(max(p95n_v), 6) if p95n_v else 0.0
            return {
                "date_range_utc": [rows_sub[0]["d"], rows_sub[-1]["d"]] if rows_sub else [],
                "days_covered": days_n,
                "total_tx": tot_tx,
                "fee_paying_ptb_tx": ptb_tx,
                "ptb_success_tx": succ_tx,
                "ptb_success_rate_pct": round((succ_tx / ptb_tx) * 100.0, 2) if ptb_tx > 0 else 0.0,
                "gasless_ptb_tx": gl_tx,
                "gasless_ptb_pct": round((gl_tx / ptb_tx) * 100.0, 2) if ptb_tx > 0 else 0.0,
                "avg_daily_total_tps": round(tot_tx / (days_n * 86400.0), 2) if days_n > 0 else 0.0,
                "peak_daily_total_tps": round(pk_tot["total_tx"] / 86400.0, 2) if pk_tot else 0.0,
                "peak_total_day_utc": pk_tot["d"] if pk_tot else None,
                "avg_daily_ptb_tps": round(ptb_tx / (days_n * 86400.0), 2) if days_n > 0 else 0.0,
                "peak_daily_ptb_tps": round(pk_ptb["ptb_tx"] / 86400.0, 2) if pk_ptb else 0.0,
                "peak_ptb_day_utc": pk_ptb["d"] if pk_ptb else None,
                "median_comp_gas_iota": med_c,
                "median_comp_gas_usd": round(med_c * iota_px, 6) if iota_px > 0 else None,
                "p95_comp_gas_iota": p95_c,
                "p95_comp_gas_usd": round(p95_c * iota_px, 6) if iota_px > 0 else None,
                "latest_day_p95_comp_gas_iota": p95c_v[-1] if p95c_v else 0.0,
                "median_net_gas_iota": med_n,
                "median_net_gas_usd": round(med_n * iota_px, 6) if iota_px > 0 else None,
                "p95_net_gas_iota": p95_n,
                "p95_net_gas_usd": round(p95_n * iota_px, 6) if iota_px > 0 else None,
            }

        econ_win_30d = _agg_econ_window(econ_daily_30d)
        econ_win_90d = _agg_econ_window([r for r in econ_daily_180d if r["d"] >= cutoff_90d_start])
        econ_win_180d = _agg_econ_window(econ_daily_180d)
        e30_ptb_tx = econ_win_30d["fee_paying_ptb_tx"]
        e30_gasless_tx = econ_win_30d["gasless_ptb_tx"]

        # All-Time TX Economics & Gasless Trends from Query 1A complete days (0 extra SU)
        sorted_sys_days = sorted(d for d in sys_by_day if d < partial_today_utc_str)
        all_tot_tx = all_ptb_tx = all_succ_tx = all_spon_tx = all_org_ptb = all_org_spon = 0
        all_peak_tot = -1
        all_peak_tot_d = ""
        all_peak_ptb = -1
        all_peak_ptb_d = ""
        spon_monthly_acc: dict[str, dict[str, int]] = {}
        spon_daily_180d: list[dict[str, Any]] = []
        s30_org_ptb = s30_org_spon = 0
        s90_ptb = s90_spon = s90_org_ptb = s90_org_spon = 0
        s180_ptb = s180_spon = s180_org_ptb = s180_org_spon = 0

        for d_str in sorted_sys_days:
            sr = sys_by_day[d_str]
            tt = sr["total_tx"]
            pt = sr["ptb_tx"]
            st = sr["ptb_success_tx"]
            sp = sr["ptb_sponsored_tx"]
            op = sr["non_hft_ptb_tx"]
            os_tx = sr["sponsored_organic_tx"]
            all_tot_tx += tt
            all_ptb_tx += pt
            all_succ_tx += st
            all_spon_tx += sp
            all_org_ptb += op
            all_org_spon += os_tx
            if tt > all_peak_tot:
                all_peak_tot = tt
                all_peak_tot_d = d_str
            if pt > all_peak_ptb:
                all_peak_ptb = pt
                all_peak_ptb_d = d_str

            m_key = d_str[:7]
            mb = spon_monthly_acc.setdefault(
                m_key, {"ptb": 0, "spon": 0, "org_ptb": 0, "org_spon": 0}
            )
            mb["ptb"] += pt
            mb["spon"] += sp
            mb["org_ptb"] += op
            mb["org_spon"] += os_tx

            if cutoff_180d_start and d_str >= cutoff_180d_start:
                s180_ptb += pt
                s180_spon += sp
                s180_org_ptb += op
                s180_org_spon += os_tx
                spon_daily_180d.append(
                    {
                        "d": d_str,
                        "fee_paying_ptb_tx": pt,
                        "gasless_ptb_tx": sp,
                        "gasless_ptb_pct": round((sp / pt) * 100.0, 2) if pt > 0 else 0.0,
                        "organic_ptb_tx": op,
                        "organic_gasless_tx": os_tx,
                        "organic_gasless_pct": round((os_tx / op) * 100.0, 2) if op > 0 else 0.0,
                    }
                )
            if cutoff_90d_start and d_str >= cutoff_90d_start:
                s90_ptb += pt
                s90_spon += sp
                s90_org_ptb += op
                s90_org_spon += os_tx
            if d_str >= cutoff_30d_start:
                s30_org_ptb += op
                s30_org_spon += os_tx

        spon_daily_30d = [r for r in spon_daily_180d if r["d"] >= cutoff_30d_start]

        all_days_n = len(sorted_sys_days)
        network_adoption = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "partial_today_excluded_utc": partial_today_utc_str,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "active_senders": {
                "all_time_all": int(sc_raw.get("all_time_senders") or 0),
                "all_time_non_hft": int(sc_raw.get("all_time_non_hft_senders") or 0),
                "all_time_excl_turingcerts": int(sc_raw.get("all_time_excl_turingcerts") or 0),
                "active_90d_all": int(sc_raw.get("active_90d_all") or 0),
                "active_90d_non_hft": int(sc_raw.get("active_90d_non_hft") or 0),
                "active_90d_excl_turingcerts": int(sc_raw.get("active_90d_excl_turingcerts") or 0),
                "active_30d_all": int(sc_raw.get("active_30d_all") or 0),
                "active_30d_non_hft": int(sc_raw.get("active_30d_non_hft") or 0),
                "active_30d_excl_turingcerts": int(sc_raw.get("active_30d_excl_turingcerts") or 0),
                "active_7d_all": int(sc_raw.get("active_7d_all") or 0),
                "active_7d_non_hft": int(sc_raw.get("active_7d_non_hft") or 0),
                "new_30d_all": new_30_all,
                "new_30d_excl_turingcerts": new_30_ex,
                "new_30d_turingcerts_only": new_30_tc,
                "turingcerts_new_sender_share_30d_pct": tc_share_30,
                "new_90d_all": new_90_all,
                "new_90d_excl_turingcerts": new_90_ex,
                "turingcerts_new_sender_share_90d_pct": tc_share_90,
                "honesty_note": (
                    f"{tc_share_30:.1f}% of trailing 30D new senders ({new_30_tc:,} of {new_30_all:,}) are "
                    "TuringCerts v2 gas-sponsored credential recipient wallets rather than standalone retail accounts. "
                    "Both inclusive and excl_turingcerts cohorts are published transparently."
                ),
                "daily_30d": daily_senders_30d,
                "daily_90d": daily_senders_90d,
                "daily_180d": daily_senders_180d,
                "weekly_30d": weekly_senders_30d,
                "weekly_13w": weekly_13w,
                "weekly_26w": weekly_26w,
                "summary_organic": summary_organic,
                "organic_peak_event": organic_peak_event,
            },
            "move_deployments": {
                "total_publish_txs_all_time": tot_pub_txs,
                "total_packages_published_all_time": tot_pkgs_pub,
                "total_non_salus_all_time": max(0, tot_pub_txs - tot_salus_pub),
                "total_salus_batch_all_time": tot_salus_pub,
                "success_publish_txs_all_time": tot_succ_pub,
                "success_rate_pct": round((tot_succ_pub / tot_pub_txs) * 100.0, 2)
                if tot_pub_txs > 0
                else 0.0,
                "peak_month_utc": peak_m_utc or None,
                "peak_month_packages": max(0, peak_m_pkgs),
                "peak_deployers_month_utc": peak_dep_m or None,
                "peak_deployers_count": max(0, peak_dep_cnt),
                "monthly": monthly_pubs,
            },
            "tx_economics": {
                "window_30d": econ_win_30d,
                "window_90d": econ_win_90d,
                "window_180d": econ_win_180d,
                "all_time": {
                    "date_range_utc": [sorted_sys_days[0], sorted_sys_days[-1]]
                    if sorted_sys_days
                    else [],
                    "days_covered": all_days_n,
                    "total_tx": all_tot_tx,
                    "fee_paying_ptb_tx": all_ptb_tx,
                    "ptb_success_tx": all_succ_tx,
                    "ptb_success_rate_pct": round((all_succ_tx / all_ptb_tx) * 100.0, 2)
                    if all_ptb_tx > 0
                    else 0.0,
                    "gasless_ptb_tx": all_spon_tx,
                    "gasless_ptb_pct": round((all_spon_tx / all_ptb_tx) * 100.0, 2)
                    if all_ptb_tx > 0
                    else 0.0,
                    "avg_daily_total_tps": round(all_tot_tx / (all_days_n * 86400.0), 2)
                    if all_days_n > 0
                    else 0.0,
                    "peak_daily_total_tps": round(all_peak_tot / 86400.0, 2)
                    if all_peak_tot > 0
                    else 0.0,
                    "peak_total_day_utc": all_peak_tot_d or None,
                    "avg_daily_ptb_tps": round(all_ptb_tx / (all_days_n * 86400.0), 2)
                    if all_days_n > 0
                    else 0.0,
                    "peak_daily_ptb_tps": round(all_peak_ptb / 86400.0, 2)
                    if all_peak_ptb > 0
                    else 0.0,
                    "peak_ptb_day_utc": all_peak_ptb_d or None,
                },
                "daily_30d": econ_daily_30d,
                "daily_180d": econ_daily_180d,
            },
        }

        # --- 2. GAS SPONSORSHIP ---
        ea = sentio_data.get("entity_attribution") or {}
        by_project_spon: list[dict[str, Any]] = []
        rw_tx_30 = rw_spon_30 = defi_tx_30 = defi_spon_30 = 0
        for gkey, gname in (
            ("real_world_projects", "real_world_project"),
            ("hft_fee_paying", "hft_fee_paying"),
            ("defi_bridge_infra", "defi_bridge_infra"),
            ("iota_frameworks", "iota_framework"),
        ):
            for erow in ea.get(gkey) or []:
                tx30 = int(erow.get("tx_30d") or 0)
                if tx30 <= 0:
                    continue
                sp30 = int(erow.get("sponsored_tx_30d") or 0)
                sp_pct = round(min(100.0, (sp30 / tx30) * 100.0), 2)
                med_g = erow.get("median_gas_30d_iota")
                if gname == "real_world_project":
                    rw_tx_30 += tx30
                    rw_spon_30 += sp30
                elif gname == "defi_bridge_infra":
                    defi_tx_30 += tx30
                    defi_spon_30 += sp30
                by_project_spon.append(
                    {
                        "id": str(erow["id"]),
                        "name": str(erow["name"]),
                        "entity_group": gname,
                        "tx_30d": tx30,
                        "sponsored_tx_30d": sp30,
                        "sponsored_pct_30d": sp_pct,
                        "success_tx_30d": int(erow.get("success_tx_30d") or 0),
                        "success_rate_30d_pct": erow.get("success_rate_30d_pct"),
                        "unique_senders_30d": int(erow.get("unique_senders_30d") or 0),
                        "median_gas_iota": med_g,
                        "median_gas_usd": round(float(med_g) * iota_px, 6)
                        if (med_g is not None and iota_px > 0)
                        else None,
                    }
                )
        group_order = {
            "real_world_project": 0,
            "hft_fee_paying": 1,
            "defi_bridge_infra": 2,
            "iota_framework": 3,
        }
        by_project_spon.sort(
            key=lambda x: (group_order.get(x["entity_group"], 9), -x["sponsored_pct_30d"], -x["tx_30d"])
        )

        monthly_spon_trend = [
            {
                "month_utc": mk,
                "fee_paying_ptb_tx": mb["ptb"],
                "gasless_ptb_tx": mb["spon"],
                "gasless_ptb_pct": round((mb["spon"] / mb["ptb"]) * 100.0, 2)
                if mb["ptb"] > 0
                else 0.0,
                "organic_ptb_tx": mb["org_ptb"],
                "organic_gasless_tx": mb["org_spon"],
                "organic_gasless_pct": round((mb["org_spon"] / mb["org_ptb"]) * 100.0, 2)
                if mb["org_ptb"] > 0
                else 0.0,
            }
            for mk, mb in sorted(spon_monthly_acc.items())
        ]

        gas_sponsorship = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "partial_today_excluded_utc": partial_today_utc_str,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "definition": "sender != gas_owner (identical to Sentio is_sponsored_tx = 1 on fee-paying PTBs)",
            "summary_30d": {
                "fee_paying_ptb_tx": e30_ptb_tx,
                "gasless_ptb_tx": e30_gasless_tx,
                "gasless_ptb_pct": round((e30_gasless_tx / e30_ptb_tx) * 100.0, 2)
                if e30_ptb_tx > 0
                else 0.0,
                "organic_ptb_tx": s30_org_ptb,
                "organic_gasless_tx": s30_org_spon,
                "organic_gasless_pct": round((s30_org_spon / s30_org_ptb) * 100.0, 2)
                if s30_org_ptb > 0
                else 0.0,
                "real_world_tx": rw_tx_30,
                "real_world_gasless_tx": rw_spon_30,
                "real_world_gasless_pct": round((rw_spon_30 / rw_tx_30) * 100.0, 2)
                if rw_tx_30 > 0
                else 0.0,
                "defi_tx": defi_tx_30,
                "defi_gasless_tx": defi_spon_30,
                "defi_gasless_pct": round((defi_spon_30 / defi_tx_30) * 100.0, 2)
                if defi_tx_30 > 0
                else 0.0,
            },
            "summary_90d": {
                "fee_paying_ptb_tx": s90_ptb,
                "gasless_ptb_tx": s90_spon,
                "gasless_ptb_pct": round((s90_spon / s90_ptb) * 100.0, 2) if s90_ptb > 0 else 0.0,
                "organic_ptb_tx": s90_org_ptb,
                "organic_gasless_tx": s90_org_spon,
                "organic_gasless_pct": round((s90_org_spon / s90_org_ptb) * 100.0, 2)
                if s90_org_ptb > 0
                else 0.0,
            },
            "summary_180d": {
                "fee_paying_ptb_tx": s180_ptb,
                "gasless_ptb_tx": s180_spon,
                "gasless_ptb_pct": round((s180_spon / s180_ptb) * 100.0, 2) if s180_ptb > 0 else 0.0,
                "organic_ptb_tx": s180_org_ptb,
                "organic_gasless_tx": s180_org_spon,
                "organic_gasless_pct": round((s180_org_spon / s180_org_ptb) * 100.0, 2)
                if s180_org_ptb > 0
                else 0.0,
            },
            "summary_all_time": {
                "fee_paying_ptb_tx": all_ptb_tx,
                "gasless_ptb_tx": all_spon_tx,
                "gasless_ptb_pct": round((all_spon_tx / all_ptb_tx) * 100.0, 2)
                if all_ptb_tx > 0
                else 0.0,
                "organic_ptb_tx": all_org_ptb,
                "organic_gasless_tx": all_org_spon,
                "organic_gasless_pct": round((all_org_spon / all_org_ptb) * 100.0, 2)
                if all_org_ptb > 0
                else 0.0,
            },
            "monthly_trend": monthly_spon_trend,
            "daily_30d": spon_daily_30d,
            "daily_180d": spon_daily_180d,
            "by_project": by_project_spon,
        }

    # --- 3. DEFI DEEP DIVE ---
    defi_deep_dive: dict[str, Any] | None = None
    if rpc_data or defi_direct_rpc or sh_ok:
        sv = (rpc_data or {}).get("onchain_stablecoins_and_vaults") or {}
        staking_live = (rpc_data or {}).get("staking_and_decentralization") or {}
        native_apy_pct = staking_live.get("stake_weighted_apy_pct")
        native_staked_iota = float((rpc_data or {}).get("supply", {}).get("total_staked_iota") or 0.0)

        # Token holder index from Sentio
        holder_by_ct: dict[str, dict[str, Any]] = {}
        if sh_ok:
            for hr in wave3_raw.get("defi_holders_rows") or []:
                ct = str(hr.get("coin_type") or "").strip()
                if ct:
                    holder_by_ct[ct] = {
                        "holders_gt0": int(hr.get("holders_gt0") or 0),
                        "holders_non_dust": int(hr.get("holders_gt_dust") or 0),
                        "first_seen_utc": format_iso_utc(hr.get("token_first_seen_utc")),
                        "last_seen_utc": format_iso_utc(hr.get("token_last_seen_utc")),
                    }

        sw_rpc = (defi_direct_rpc or {}).get("swirl") or {}
        tl_rpc = (defi_direct_rpc or {}).get("tokenlabs") or {}
        sw_rate = float(sw_rpc.get("exchange_rate_iota_per_stiota") or 1.0)
        tl_rate = float(tl_rpc.get("exchange_rate_iota_per_viota") or 1.0)
        dl_proto_by_slug = {
            str(p.get("slug") or "").lower(): p
            for p in ((llama_data or {}).get("defi_protocols") or [])
        }

        # 3A. Pools Finance (All 14 Pools + 30D Swap Volume)
        swaps_by_pool: dict[str, dict[str, Any]] = {}
        if sh_ok:
            for swr in wave3_raw.get("pools_swaps_rows") or []:
                pid = normalize_addr(swr.get("pool_id"))
                if pid:
                    swaps_by_pool[pid] = {
                        "swaps_30d": int(swr.get("swaps_30d") or 0),
                        "unique_swappers_30d": int(swr.get("unique_swappers_30d") or 0),
                        "sum_a_in_raw": float(swr.get("sum_a_in_raw") or 0.0),
                        "sum_a_out_raw": float(swr.get("sum_a_out_raw") or 0.0),
                        "sum_b_in_raw": float(swr.get("sum_b_in_raw") or 0.0),
                        "sum_b_out_raw": float(swr.get("sum_b_out_raw") or 0.0),
                    }

        major_asset_meta: dict[str, tuple[str, int, float]] = {
            "0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA": ("IOTA", 9, iota_px),
            "0x2::iota::IOTA": ("IOTA", 9, iota_px),
            STIOTA_COIN_TYPE: ("stIOTA", 9, iota_px * sw_rate),
            VIOTA_COIN_TYPE: ("vIOTA", 9, iota_px * tl_rate),
            USDT0_COIN_TYPE: ("USDT0", 6, 1.0),
        }
        if btc_px > 0:
            major_asset_meta[IBTC_COIN_TYPE] = ("iBTC", 10, btc_px)

        vusd_amm_spot: float | None = None
        parsed_14: list[dict[str, Any]] = []
        for pnode in pools_finance_nodes or []:
            paddr = normalize_addr(pnode.get("address"))
            contents = ((pnode.get("asMoveObject") or {}).get("contents") or {})
            trepr = str((contents.get("type") or {}).get("repr") or "")
            m = re.search(r"Pool<([^,]+),\s*([^>]+)>", trepr)
            if not m:
                continue
            ta, tb = m.group(1).strip(), m.group(2).strip()
            pjson = contents.get("json") or {}
            va = int((pjson.get("coin_a") or {}).get("value") or 0)
            vb = int((pjson.get("coin_b") or {}).get("value") or 0)
            tf_num = int(pjson.get("trade_fee_numerator") or 3)
            tf_den = int(pjson.get("trade_fee_denominator") or 1000)
            pf_num = int(pjson.get("protocol_fee_numerator") or 25)
            pf_den = int(pjson.get("protocol_fee_denominator") or 100)
            is_stable = bool(pjson.get("isStable", False))
            parsed_14.append(
                {
                    "pool_id": paddr,
                    "ta": ta,
                    "tb": tb,
                    "va": va,
                    "vb": vb,
                    "trade_fee_pct": round((tf_num / tf_den) * 100.0, 4) if tf_den > 0 else 0.3,
                    "protocol_fee_share_pct": round((pf_num / pf_den) * 100.0, 2) if pf_den > 0 else 25.0,
                    "is_stable": is_stable,
                }
            )
            if ta.endswith("::iota::IOTA") and tb == VUSD_COIN_TYPE and va > 0 and vb > 0 and iota_px > 0:
                vusd_amm_spot = ((va / 1e9) * iota_px) / (vb / 1e6)
            elif tb.endswith("::iota::IOTA") and ta == VUSD_COIN_TYPE and va > 0 and vb > 0 and iota_px > 0:
                vusd_amm_spot = ((vb / 1e9) * iota_px) / (va / 1e6)

        vusd_mtm_px = vusd_amm_spot if (vusd_amm_spot is not None and vusd_amm_spot > 0) else 1.0
        pools_out_all: list[dict[str, Any]] = []
        pf_mtm_total = 0.0
        pf_par_total = 0.0
        pf_total_swaps = 0
        pf_total_vol_usd = 0.0
        stiota_amm_rate: float | None = None
        viota_amm_rate: float | None = None

        def _coin_sym_dec(ct: str) -> tuple[str, int, float | None]:
            if ct in major_asset_meta:
                sym, dec, px = major_asset_meta[ct]
                return sym, dec, px
            if ct == VUSD_COIN_TYPE:
                return "VUSD", 6, vusd_mtm_px
            if ct in POOLS_MINOR_COIN_META:
                sym, dec = POOLS_MINOR_COIN_META[ct]
                return sym, dec, None
            return ct.split("::")[-1], 9, None

        for pinfo in parsed_14:
            paddr = pinfo["pool_id"]
            ta, tb, va, vb = pinfo["ta"], pinfo["tb"], pinfo["va"], pinfo["vb"]
            sa, dec_a, px_a = _coin_sym_dec(ta)
            sb, dec_b, px_b = _coin_sym_dec(tb)
            res_a = va / (10**dec_a)
            res_b = vb / (10**dec_b)

            # Implied price for minor token if paired with a priced token (constant product)
            if px_a is not None and px_b is None and res_b > 0 and res_a > 0:
                px_b = (res_a * px_a) / res_b
            elif px_b is not None and px_a is None and res_a > 0 and res_b > 0:
                px_a = (res_b * px_b) / res_a

            mtm_a = res_a * (px_a or 0.0)
            mtm_b = res_b * (px_b or 0.0)
            mtm_tvl = mtm_a + mtm_b
            par_a = res_a * (1.0 if sa == "VUSD" else (px_a or 0.0))
            par_b = res_b * (1.0 if sb == "VUSD" else (px_b or 0.0))
            par_tvl = par_a + par_b
            pf_mtm_total += mtm_tvl
            pf_par_total += par_tvl

            # Spot price & peg deviation for key pairs
            spot_label = ""
            peg_dev_pct: float | None = None
            if {sa, sb} == {"IOTA", "VUSD"} and res_a > 0 and res_b > 0 and iota_px > 0:
                v_spot = ((res_a * iota_px) / res_b) if sa == "IOTA" else ((res_b * iota_px) / res_a)
                peg_dev_pct = round((v_spot - 1.0) * 100.0, 2)
                spot_label = f"1 VUSD = ${v_spot:.4f}"
            elif {sa, sb} == {"stIOTA", "VUSD"} and res_a > 0 and res_b > 0 and iota_px > 0:
                st_px = iota_px * sw_rate
                v_spot = ((res_a * st_px) / res_b) if sa == "stIOTA" else ((res_b * st_px) / res_a)
                peg_dev_pct = round((v_spot - 1.0) * 100.0, 2)
                spot_label = f"1 VUSD = ${v_spot:.4f}"
            elif {sa, sb} == {"IOTA", "vIOTA"} and res_a > 0 and res_b > 0:
                r_viota = (res_a / res_b) if sa == "IOTA" else (res_b / res_a)
                viota_amm_rate = r_viota
                peg_dev_pct = round(((r_viota / tl_rate) - 1.0) * 100.0, 2) if tl_rate > 0 else None
                spot_label = f"1 vIOTA = {r_viota:.5f} IOTA"
            elif {sa, sb} == {"IOTA", "stIOTA"} and res_a > 0 and res_b > 0:
                r_stiota = (res_a / res_b) if sa == "IOTA" else (res_b / res_a)
                stiota_amm_rate = r_stiota
                peg_dev_pct = round(((r_stiota / sw_rate) - 1.0) * 100.0, 2) if sw_rate > 0 else None
                spot_label = f"1 stIOTA = {r_stiota:.5f} IOTA"
            elif {sa, sb} == {"stIOTA", "vIOTA"} and res_a > 0 and res_b > 0 and tl_rate > 0:
                r_st_v = (res_b / res_a) if sa == "stIOTA" else (res_a / res_b)
                fair_st_v = sw_rate / tl_rate
                peg_dev_pct = round(((r_st_v / fair_st_v) - 1.0) * 100.0, 2)
                spot_label = f"1 stIOTA = {r_st_v:.5f} vIOTA"
            elif {sa, sb} == {"IOTA", "USDT0"} and res_a > 0 and res_b > 0 and iota_px > 0:
                i_spot = (res_b / res_a) if sa == "IOTA" else (res_a / res_b)
                peg_dev_pct = round(((i_spot / iota_px) - 1.0) * 100.0, 2)
                spot_label = f"1 IOTA = ${i_spot:.5f}"

            # 30D swap volume (use non-VUSD major asset leg first to avoid double-counting or par distortion)
            sw_rec = swaps_by_pool.get(paddr) or {}
            sw_cnt = int(sw_rec.get("swaps_30d") or 0)
            sw_uniq = int(sw_rec.get("unique_swappers_30d") or 0)
            a_tot_tok = (float(sw_rec.get("sum_a_in_raw") or 0.0) + float(sw_rec.get("sum_a_out_raw") or 0.0)) / (10**dec_a)
            b_tot_tok = (float(sw_rec.get("sum_b_in_raw") or 0.0) + float(sw_rec.get("sum_b_out_raw") or 0.0)) / (10**dec_b)
            if ta in major_asset_meta and px_a is not None:
                vol_usd = a_tot_tok * px_a
            elif tb in major_asset_meta and px_b is not None:
                vol_usd = b_tot_tok * px_b
            elif px_a is not None:
                vol_usd = a_tot_tok * px_a
            elif px_b is not None:
                vol_usd = b_tot_tok * px_b
            else:
                vol_usd = 0.0
            pf_total_swaps += sw_cnt
            pf_total_vol_usd += vol_usd

            pools_out_all.append(
                {
                    "pool_id": paddr,
                    "pair": f"{sa}/{sb}",
                    "coin_a_symbol": sa,
                    "coin_b_symbol": sb,
                    "reserve_a": compact_num(res_a, 6 if sa == "iBTC" else 2),
                    "reserve_b": compact_num(res_b, 6 if sb == "iBTC" else 2),
                    "mtm_tvl_usd": compact_num(mtm_tvl, 2),
                    "par_tvl_usd": compact_num(par_tvl, 2),
                    "trade_fee_pct": pinfo["trade_fee_pct"],
                    "protocol_fee_share_pct": pinfo["protocol_fee_share_pct"],
                    "is_stable": pinfo["is_stable"],
                    "spot_price_label": spot_label or None,
                    "peg_deviation_pct": peg_dev_pct,
                    "swaps_30d": sw_cnt,
                    "unique_swappers_30d": sw_uniq,
                    "volume_30d_usd": compact_num(vol_usd, 2),
                    "iotascan_url": f"https://iotascan.com/mainnet/object/{paddr}",
                }
            )
        pools_out_all.sort(key=lambda x: (float(x["mtm_tvl_usd"]), float(x["volume_30d_usd"])), reverse=True)
        pf_dl_tvl = float((dl_proto_by_slug.get("pools-finance") or {}).get("tvl_usd") or 0.0)
        pools_swap_summary = {
            "window_days": 30,
            "date_range_utc": [str((wave3_raw or {}).get("cutoff_30d_start") or ""), last_complete_day_utc_str]
            if sh_ok
            else [],
            "total_swaps_30d": pf_total_swaps,
            "total_volume_usd_30d": round(pf_total_vol_usd, 2),
        }
        pools_finance_deep = {
            "total_pools": len(pools_out_all),
            "defillama_tvl_usd": round(pf_dl_tvl, 2),
            "mtm_tvl_usd": round(pf_mtm_total, 2),
            "par_tvl_usd": round(pf_par_total, 2),
            "omitted_vs_defillama_mtm_usd": round(max(0.0, pf_mtm_total - pf_dl_tvl), 2),
            "vusd_amm_spot_price_usd": round(vusd_amm_spot, 4) if vusd_amm_spot is not None else None,
            "vusd_depeg_pct": round((vusd_amm_spot - 1.0) * 100.0, 2)
            if vusd_amm_spot is not None
            else None,
            "swap_volume_30d": pools_swap_summary,
            "pools": pools_out_all,
        }
        patches["pools_finance_patch"] = {
            "mtm_tvl_usd": round(pf_mtm_total, 2),
            "par_tvl_usd": round(pf_par_total, 2),
            "swap_volume_30d": pools_swap_summary,
            "all_pools": pools_out_all,
        }

        # 3B. Virtue Money (Vaults + StabilityPool + VUSD Peg/Incident Audit)
        asset_prices = {
            "IOTA": iota_px,
            "stIOTA": iota_px * sw_rate,
            "vIOTA": iota_px * tl_rate,
            "iBTC": btc_px,
        }
        virtue_vaults_deep: list[dict[str, Any]] = []
        v_tot_col_usd = 0.0
        v_tot_debt_usd = 0.0
        v_tot_pos = 0
        virtue_amount_by_asset: dict[str, float] = {}
        for vrow in (defi_direct_rpc or {}).get("virtue_vaults") or []:
            asym = str(vrow["asset"])
            apx = asset_prices.get(asym, 0.0)
            amt = float(vrow["amount"])
            virtue_amount_by_asset[asym] = amt
            val_usd = round(amt * apx, 2)
            debt = float(vrow["vusd_minted_usd"])
            mcr = float(vrow.get("min_cr_pct") or 110.0)
            cr_pct = round((val_usd / debt) * 100.0, 2) if debt > 0 else None
            v_tot_col_usd += val_usd
            v_tot_debt_usd += debt
            v_tot_pos += int(vrow.get("open_positions") or 0)
            virtue_vaults_deep.append(
                {
                    "asset": asym,
                    "vault_object_id": vrow["vault_object_id"],
                    "decimals": vrow["decimals"],
                    "amount": amt,
                    "price_usd": round(apx, 6),
                    "value_usd": val_usd,
                    "vusd_minted_usd": debt,
                    "supply_cap_usd": vrow.get("supply_cap_usd"),
                    "cr_pct": cr_pct,
                    "min_cr_pct": mcr,
                    "interest_rate_pct": vrow.get("interest_rate_pct"),
                    "open_positions": int(vrow.get("open_positions") or 0),
                    "is_under_mcr": bool(cr_pct is not None and cr_pct < mcr),
                    "is_cap_paused": bool(vrow.get("is_cap_paused", False)),
                    "iotascan_url": f"https://iotascan.com/mainnet/object/{vrow['vault_object_id']}",
                }
            )
        virtue_vaults_deep.sort(key=lambda x: x["value_usd"], reverse=True)
        agg_cr_pct = round((v_tot_col_usd / v_tot_debt_usd) * 100.0, 2) if v_tot_debt_usd > 0 else None

        sp_raw = (defi_direct_rpc or {}).get("virtue_stability_pool") or {}
        sp_face = float(sp_raw.get("vusd_balance_face_usd") or 0.0)
        stability_pool_deep = {
            **sp_raw,
            "vusd_balance_mtm_usd": round(sp_face * vusd_mtm_px, 2),
        }

        vusd_cap_sup = float(sv.get("vusd_supply_usd") or 0.0)
        vusd_h_info = holder_by_ct.get(VUSD_COIN_TYPE) or {}
        vusd_top_out: list[dict[str, Any]] = []
        inc_addr: str | None = None
        inc_bal: float | None = None
        if sh_ok:
            for vr in wave3_raw.get("vusd_top10_rows") or []:
                addr = normalize_addr(vr.get("owner_address"))
                bal = round(float(vr.get("bal_vusd") or 0.0), 2)
                if not addr or bal <= 0:
                    continue
                sh_pct = round((bal / vusd_cap_sup) * 100.0, 2) if vusd_cap_sup > 0 else 0.0
                lbl = None
                if addr.startswith("0x381d5b5f"):
                    lbl = "Aug 28 Switchboard Oracle Incident Wallet (Dormant)"
                    inc_addr = addr
                    inc_bal = bal
                elif addr.startswith("0x014366e0"):
                    lbl = "Primary Pools Finance LP Wallet"
                elif addr.startswith("0x231b8f89"):
                    lbl = "Virtue pyth_lazer_rule Deployer"
                elif known_addr_labels_ref and addr in known_addr_labels_ref:
                    lbl = known_addr_labels_ref[addr][0]
                vusd_top_out.append(
                    {
                        "address": addr,
                        "balance_vusd": bal,
                        "share_pct": sh_pct,
                        "label": lbl,
                        "first_ts_utc": format_iso_utc(vr.get("first_ts")),
                        "last_ts_utc": format_iso_utc(vr.get("last_ts")),
                        "iotascan_url": f"https://iotascan.com/mainnet/account/{addr}",
                    }
                )
        if inc_addr is None and vusd_top_out:
            inc_addr = vusd_top_out[0]["address"]
            inc_bal = vusd_top_out[0]["balance_vusd"]
        inc_share = (
            round((inc_bal / vusd_cap_sup) * 100.0, 2)
            if (inc_bal is not None and vusd_cap_sup > 0)
            else None
        )
        vusd_peg_audit = {
            "treasury_cap_supply_usd": round(vusd_cap_sup, 2),
            "active_vault_debt_usd": round(v_tot_debt_usd, 2),
            "unbacked_supply_gap_usd": round(max(0.0, vusd_cap_sup - v_tot_debt_usd), 2),
            "amm_spot_price_usd": round(vusd_amm_spot, 4) if vusd_amm_spot is not None else None,
            "depeg_pct": round((vusd_amm_spot - 1.0) * 100.0, 2)
            if vusd_amm_spot is not None
            else None,
            "wallet_holders_gt0": vusd_h_info.get("holders_gt0"),
            "wallet_holders_non_dust": vusd_h_info.get("holders_non_dust"),
            "incident_date_utc": "2026-08-28",
            "incident_wallet_address": inc_addr,
            "incident_wallet_vusd_usd": inc_bal,
            "incident_wallet_share_pct": inc_share,
            "top_holders": vusd_top_out,
            "disclosure": (
                f"Live VUSD TreasuryCap is ${vusd_cap_sup:,.2f}, while Virtue's 4 active vaults back "
                f"${v_tot_debt_usd:,.2f} debt (${v_tot_col_usd:,.2f} collateral, {agg_cr_pct}% CR). "
                f"Single dormant wallet {(inc_addr or '')[:10]}... holds ${inc_bal or 0:,.2f} VUSD ({inc_share or 0}% of supply) "
                "from the Aug 28, 2026 Switchboard Move oracle key compromise (not a Virtue vault bug), explaining the "
                f"secondary AMM peg at ${vusd_amm_spot or 0:.4f}."
            ),
        }
        virtue_deep = {
            "total_collateral_tvl_usd": round(v_tot_col_usd, 2),
            "total_active_vault_debt_usd": round(v_tot_debt_usd, 2),
            "aggregate_cr_pct": agg_cr_pct,
            "total_open_positions": v_tot_pos,
            "vaults": virtue_vaults_deep,
            "stability_pool": stability_pool_deep,
            "vusd_peg_audit": vusd_peg_audit,
        }
        patches["virtue_patch"] = {
            "aggregate_cr_pct": agg_cr_pct,
            "total_open_positions": v_tot_pos,
            "stability_pool": stability_pool_deep,
            "vusd_peg_audit": vusd_peg_audit,
        }

        # 3C. USDT0 LayerZero OFT Bridge Flows
        usdt0_live_sup = float(sv.get("usdt0_supply_usd") or 0.0)
        rm_vault_tot = float(sv.get("real_markets_primary_vault_usdt0_usd") or 0.0) + float(
            sv.get("real_markets_secondary_vault_usdt0_usd") or 0.0
        )
        usdt0_h_info = holder_by_ct.get(USDT0_COIN_TYPE) or {}
        oft_by_day: dict[str, dict[str, Any]] = {}
        oft_by_eid: dict[int, dict[str, Any]] = {}
        c30_s = str((wave3_raw or {}).get("cutoff_30d_start") or "")
        c90_s = str((wave3_raw or {}).get("cutoff_90d_start") or "")
        oft_win = {
            k: {"in_tx": 0, "in_usd": 0.0, "out_tx": 0, "out_usd": 0.0, "net_usd": 0.0}
            for k in ("30d", "90d", "all")
        }
        if sh_ok:
            for r in wave3_raw.get("usdt0_oft_rows") or []:
                d_str = str(r.get("day_utc") or "")
                if not d_str or d_str >= partial_today_utc_str:
                    continue
                direction = str(r.get("direction") or "")
                txc = int(r.get("tx_count") or 0)
                usd = float(r.get("amount_usd") or 0.0)
                peer_eid = int(r.get("src_eid") or 0) if direction == "in" else int(r.get("dst_eid") or 0)

                drec = oft_by_day.setdefault(
                    d_str, {"in_tx": 0, "in_usd": 0.0, "out_tx": 0, "out_usd": 0.0}
                )
                erec = oft_by_eid.setdefault(
                    peer_eid, {"eid": peer_eid, "in_tx": 0, "in_usd": 0.0, "out_tx": 0, "out_usd": 0.0}
                )
                targets = ["all"]
                if c90_s and d_str >= c90_s:
                    targets.append("90d")
                if c30_s and d_str >= c30_s:
                    targets.append("30d")

                if direction == "in":
                    drec["in_tx"] += txc
                    drec["in_usd"] += usd
                    erec["in_tx"] += txc
                    erec["in_usd"] += usd
                    for tk in targets:
                        oft_win[tk]["in_tx"] += txc
                        oft_win[tk]["in_usd"] += usd
                else:
                    drec["out_tx"] += txc
                    drec["out_usd"] += usd
                    erec["out_tx"] += txc
                    erec["out_usd"] += usd
                    for tk in targets:
                        oft_win[tk]["out_tx"] += txc
                        oft_win[tk]["out_usd"] += usd

        for wk in oft_win:
            oft_win[wk]["in_usd"] = round(oft_win[wk]["in_usd"], 2)
            oft_win[wk]["out_usd"] = round(oft_win[wk]["out_usd"], 2)
            oft_win[wk]["net_usd"] = round(oft_win[wk]["in_usd"] - oft_win[wk]["out_usd"], 2)

        tot_gross_oft = sum(e["in_usd"] + e["out_usd"] for e in oft_by_eid.values())
        peer_chains_out = [
            {
                "eid": eid,
                "chain_name": LZ_EID_NAMES.get(eid, f"LayerZero EID {eid}"),
                "in_tx": rec["in_tx"],
                "in_usd": round(rec["in_usd"], 2),
                "out_tx": rec["out_tx"],
                "out_usd": round(rec["out_usd"], 2),
                "net_usd": round(rec["in_usd"] - rec["out_usd"], 2),
                "share_pct": round(((rec["in_usd"] + rec["out_usd"]) / tot_gross_oft) * 100.0, 2)
                if tot_gross_oft > 0
                else 0.0,
            }
            for eid, rec in sorted(
                oft_by_eid.items(), key=lambda kv: kv[1]["in_usd"] + kv[1]["out_usd"], reverse=True
            )
        ]

        # Build dense daily series from first inbound mint (2026-09-17) or cutoff_90d_start through last_complete_day
        oft_daily_series: list[dict[str, Any]] = []
        if oft_by_day:
            first_in_days = [d for d, v in oft_by_day.items() if v["in_usd"] > 0]
            series_start = min(first_in_days) if first_in_days else min(oft_by_day)
            if c90_s and c90_s < series_start:
                series_start = c90_s
            pre_cum = sum(
                v["in_usd"] - v["out_usd"] for d, v in oft_by_day.items() if d < series_start
            )
            cum_net = pre_cum
            for d_str in _date_list_inclusive(series_start, last_complete_day_utc_str):
                v = oft_by_day.get(d_str) or {"in_tx": 0, "in_usd": 0.0, "out_tx": 0, "out_usd": 0.0}
                net_d = v["in_usd"] - v["out_usd"]
                cum_net += net_d
                oft_daily_series.append(
                    {
                        "d": d_str,
                        "in_tx": v["in_tx"],
                        "in_usd": compact_num(v["in_usd"], 2),
                        "out_tx": v["out_tx"],
                        "out_usd": compact_num(v["out_usd"], 2),
                        "net_usd": compact_num(net_d, 2),
                        "cumulative_net_usd": compact_num(cum_net, 2),
                    }
                )

        usdt0_bridge_deep = {
            "oft_package_id": USDT0_OFT_PACKAGE_ID,
            "oft_shared_object_id": sv.get("usdt0_oft_object_id"),
            "live_supply_usd": round(usdt0_live_sup, 2),
            "reconciliation_diff_vs_live_usd": round(usdt0_live_sup - oft_win["all"]["net_usd"], 2),
            "real_markets_vault_share_pct": round((rm_vault_tot / usdt0_live_sup) * 100.0, 2)
            if usdt0_live_sup > 0
            else 0.0,
            "wallet_holders_gt0": usdt0_h_info.get("holders_gt0"),
            "wallet_holders_non_dust": usdt0_h_info.get("holders_non_dust"),
            "windows": oft_win,
            "by_peer_chain": peer_chains_out,
            "daily_series": oft_daily_series,
        }

        # 3D. LST Comparison (Swirl stIOTA vs TokenLabs vIOTA)
        as_of_dt = datetime.strptime(last_complete_day_utc_str, "%Y-%m-%d").date()

        def _lst_apy(rate: float, launch_ymd: str) -> tuple[int, float | None]:
            d_live = max(1, (as_of_dt - datetime.strptime(launch_ymd, "%Y-%m-%d").date()).days)
            if rate <= 0:
                return d_live, None
            cagr = ((rate ** (365.0 / float(d_live))) - 1.0) * 100.0
            return d_live, round(cagr, 2)

        sw_days, sw_apy = _lst_apy(sw_rate, SWIRL_LAUNCH_DATE_UTC)
        tl_days, tl_apy = _lst_apy(tl_rate, TOKENLABS_VIOTA_LAUNCH_DATE_UTC)
        sw_h = holder_by_ct.get(STIOTA_COIN_TYPE) or {}
        tl_h = holder_by_ct.get(VIOTA_COIN_TYPE) or {}
        sw_sup = float(sw_rpc.get("st_iota_supply") or 0.0)
        tl_sup = float(tl_rpc.get("v_iota_supply") or 0.0)
        sw_v_amt = virtue_amount_by_asset.get("stIOTA", 0.0)
        tl_v_amt = virtue_amount_by_asset.get("vIOTA", 0.0)
        sw_tvl = round(float(sw_rpc.get("underlying_iota") or 0.0) * iota_px, 2) if iota_px > 0 else None
        tl_tvl = round(float(tl_rpc.get("underlying_iota") or 0.0) * iota_px, 2) if iota_px > 0 else None

        lst_protocols = [
            {
                "id": "swirl",
                "name": "Swirl",
                "symbol": "stIOTA",
                "coin_type": STIOTA_COIN_TYPE,
                "pool_object_id": SWIRL_NATIVE_POOL_ID,
                "launch_date_utc": SWIRL_LAUNCH_DATE_UTC,
                "days_live": sw_days,
                "underlying_iota": sw_rpc.get("underlying_iota"),
                "lst_supply": sw_sup,
                "exchange_rate_iota": sw_rate,
                "amm_rate_iota": round(stiota_amm_rate, 6) if stiota_amm_rate is not None else None,
                "amm_peg_deviation_pct": round(((stiota_amm_rate / sw_rate) - 1.0) * 100.0, 2)
                if (stiota_amm_rate is not None and sw_rate > 0)
                else None,
                "base_reward_fee_pct": sw_rpc.get("base_reward_fee_pct"),
                "implied_apy_since_launch_pct": sw_apy,
                "vs_native_apy_spread_pct": round(sw_apy - float(native_apy_pct), 2)
                if (sw_apy is not None and native_apy_pct is not None)
                else None,
                "tvl_usd": sw_tvl,
                "defillama_tvl_usd": (dl_proto_by_slug.get("swirl") or {}).get("tvl_usd"),
                "wallet_holders_gt0": sw_h.get("holders_gt0"),
                "wallet_holders_non_dust": sw_h.get("holders_non_dust"),
                "virtue_vault_collateral_amount": round(sw_v_amt, 4),
                "virtue_vault_supply_share_pct": round((sw_v_amt / sw_sup) * 100.0, 2)
                if sw_sup > 0
                else 0.0,
            },
            {
                "id": "tokenlabs",
                "name": "TokenLabs",
                "symbol": "vIOTA",
                "coin_type": VIOTA_COIN_TYPE,
                "pool_object_id": TOKENLABS_NATIVE_POOL_ID,
                "launch_date_utc": TOKENLABS_VIOTA_LAUNCH_DATE_UTC,
                "days_live": tl_days,
                "underlying_iota": tl_rpc.get("underlying_iota"),
                "lst_supply": tl_sup,
                "exchange_rate_iota": tl_rate,
                "amm_rate_iota": round(viota_amm_rate, 6) if viota_amm_rate is not None else None,
                "amm_peg_deviation_pct": round(((viota_amm_rate / tl_rate) - 1.0) * 100.0, 2)
                if (viota_amm_rate is not None and tl_rate > 0)
                else None,
                "base_reward_fee_pct": tl_rpc.get("base_reward_fee_pct"),
                "implied_apy_since_launch_pct": tl_apy,
                "vs_native_apy_spread_pct": round(tl_apy - float(native_apy_pct), 2)
                if (tl_apy is not None and native_apy_pct is not None)
                else None,
                "tvl_usd": tl_tvl,
                "defillama_tvl_usd": (dl_proto_by_slug.get("tokenlabs") or {}).get("tvl_usd"),
                "wallet_holders_gt0": tl_h.get("holders_gt0"),
                "wallet_holders_non_dust": tl_h.get("holders_non_dust"),
                "virtue_vault_collateral_amount": round(tl_v_amt, 4),
                "virtue_vault_supply_share_pct": round((tl_v_amt / tl_sup) * 100.0, 2)
                if tl_sup > 0
                else 0.0,
            },
        ]
        lst_comparison_deep = {
            "native_staking_apy_pct": native_apy_pct,
            "native_total_staked_iota": round(native_staked_iota, 2),
            "protocols": lst_protocols,
        }
        patches["swirl_patch"] = {
            "launch_date_utc": SWIRL_LAUNCH_DATE_UTC,
            "implied_apy_since_launch_pct": sw_apy,
            "wallet_holders_gt0": sw_h.get("holders_gt0"),
        }
        patches["tokenlabs_patch"] = {
            "launch_date_utc": TOKENLABS_VIOTA_LAUNCH_DATE_UTC,
            "implied_apy_since_launch_pct": tl_apy,
            "wallet_holders_gt0": tl_h.get("holders_gt0"),
        }

        # 3E. Echo Protocol iBTC Bridge Status
        ibtc_sup = sv.get("ibtc_supply_ibtc")
        ibtc_usd = round(float(ibtc_sup) * btc_px, 2) if (ibtc_sup is not None and btc_px > 0) else None
        ibtc_h = holder_by_ct.get(IBTC_COIN_TYPE) or {}
        ibtc_v_amt = virtue_amount_by_asset.get("iBTC", 0.0)
        ibtc_frozen = False
        ibtc_frozen_since: str | None = None
        ibtc_claims = 0
        ibtc_withdraws = 0
        ibtc_last_claim: str | None = None
        ibtc_last_wd: str | None = None
        if sh_ok:
            for ibr in wave3_raw.get("ibtc_status_rows") or []:
                ekind = str(ibr.get("event_kind") or "")
                etype = str(ibr.get("type") or "")
                ecnt = int(ibr.get("event_count") or 0)
                if ekind == "emergency_op" or etype.endswith("::EmergencyOpEvent"):
                    raw_lf = ibr.get("latest_fields")
                    try:
                        parsed_lf = json.loads(raw_lf) if isinstance(raw_lf, str) else (raw_lf or {})
                        ibtc_frozen = bool(parsed_lf.get("frozen", False))
                    except Exception:  # noqa: BLE001
                        ibtc_frozen = "true" in str(raw_lf).lower()
                    if ibtc_frozen:
                        ibtc_frozen_since = format_iso_utc(ibr.get("last_ts_utc"))
                elif ekind == "claim" or etype.endswith("::TokenTransferClaimed"):
                    ibtc_claims = ecnt
                    ibtc_last_claim = format_iso_utc(ibr.get("last_ts_utc"))
                elif ekind == "withdraw" or etype.endswith("::TokenWithdrawEvent"):
                    ibtc_withdraws = ecnt
                    ibtc_last_wd = format_iso_utc(ibr.get("last_ts_utc"))
        echo_ibtc_deep = {
            "coin_type": IBTC_COIN_TYPE,
            "decimals": 10,
            "supply_ibtc": ibtc_sup,
            "supply_usd": ibtc_usd,
            "wallet_holders_gt0": ibtc_h.get("holders_gt0"),
            "wallet_holders_non_dust": ibtc_h.get("holders_non_dust"),
            "virtue_vault_ibtc": round(ibtc_v_amt, 8),
            "virtue_vault_share_pct": round((ibtc_v_amt / float(ibtc_sup)) * 100.0, 2)
            if (ibtc_sup and float(ibtc_sup) > 0)
            else 0.0,
            "bridge_frozen": ibtc_frozen,
            "frozen_since_utc": ibtc_frozen_since,
            "claims_count_all": ibtc_claims,
            "withdraws_count_all": ibtc_withdraws,
            "last_claim_utc": ibtc_last_claim,
            "last_withdraw_utc": ibtc_last_wd,
            "status_alert": (
                f"BRIDGE FROZEN since {(ibtc_frozen_since or '')[:10]} via bridge::EmergencyOpEvent "
                f"(zero claims since {(ibtc_last_claim or 'N/A')[:10]}, zero withdrawals since {(ibtc_last_wd or 'N/A')[:10]})."
                if ibtc_frozen
                else "Bridge active."
            ),
        }
        patches["echo_ibtc"] = echo_ibtc_deep

        # 3F. Emerging Ecosystem (IOTA Names + Cyberperp + IF Gate + GreenQubyte + Seedlot + Baldur)
        names_monthly: list[dict[str, Any]] = []
        tot_added = tot_removed = tot_target = tot_rev = tot_rev_unset = tot_udata = 0
        if sh_ok:
            for nr in wave3_raw.get("names_ev_rows") or []:
                m_utc = str(nr.get("month_utc") or "")
                add_c = int(nr.get("added") or 0)
                rem_c = int(nr.get("removed") or 0)
                tgt_c = int(nr.get("target_set") or 0)
                rev_c = int(nr.get("reverse_set") or 0)
                rev_u = int(nr.get("reverse_unset") or 0)
                ud_c = int(nr.get("user_data_set") or 0)
                tot_added += add_c
                tot_removed += rem_c
                tot_target += tgt_c
                tot_rev += rev_c
                tot_rev_unset += rev_u
                tot_udata += ud_c
                names_monthly.append(
                    {
                        "month_utc": m_utc,
                        "added": add_c,
                        "removed": rem_c,
                        "net_added": add_c - rem_c,
                        "target_set": tgt_c,
                        "reverse_set": rev_c,
                    }
                )
        user_reg_txs = admin_reg_txs = renewal_txs = renewal_calls = 0
        if sh_ok:
            for cr in wave3_raw.get("names_calls_rows") or []:
                mod = str(cr.get("module") or "")
                fn = str(cr.get("function") or "")
                txc = int(cr.get("txs") or 0)
                calls_c = int(cr.get("calls") or 0)
                if mod == "payment" and fn == "register":
                    user_reg_txs = txc
                elif mod == "admin" and fn == "register_names":
                    admin_reg_txs = txc
                elif mod == "payment" and fn == "renew":
                    renewal_txs = txc
                    renewal_calls = calls_c

        iota_names_stats = {
            "package_id": IOTA_NAMES_PACKAGE_ID,
            "registry_object_id": IOTA_NAMES_REGISTRY_ID,
            "active_names": max(0, tot_added - tot_removed),
            "total_registered": tot_added,
            "total_removed": tot_removed,
            "user_register_txs": user_reg_txs,
            "admin_register_txs": admin_reg_txs,
            "renewal_txs": renewal_txs,
            "renewal_calls": renewal_calls,
            "target_address_set_events": tot_target,
            "reverse_lookup_set_events": tot_rev,
            "reverse_lookup_unset_events": tot_rev_unset,
            "user_data_set_events": tot_udata,
            "monthly_series": names_monthly,
        }
        patches["iota_names_stats"] = iota_names_stats

        em_by_pkg: dict[str, dict[str, Any]] = {}
        if sh_ok:
            for er in wave3_raw.get("emerging_rows") or []:
                pk = normalize_addr(er.get("package"))
                if pk:
                    em_by_pkg[pk] = {
                        "txs_all": int(er.get("txs_all") or 0),
                        "txs_30d": int(er.get("txs_30d") or 0),
                        "calls": int(er.get("calls") or 0),
                        "first_seen_utc": format_iso_utc(er.get("first_seen_utc")),
                        "last_seen_utc": format_iso_utc(er.get("last_seen_utc")),
                    }

        ea_all_by_id: dict[str, dict[str, Any]] = {}
        if sh_ok:
            ea_blk = sentio_data.get("entity_attribution") or {}
            for gk in ("real_world_projects", "defi_bridge_infra", "iota_frameworks"):
                for erow in ea_blk.get(gk) or []:
                    ea_all_by_id[str(erow["id"])] = erow

        cp_v2 = em_by_pkg.get("0xfdccf09798b9265b5a774c2ecbe65a54dbd62ebd0f7645c35d53a2d0d9e9cf21") or {}
        cp_v1 = em_by_pkg.get("0x9ce7f6e1575d59241a4e9d8029ed527ec01e867bfb8639698c483b5757bcd079") or {}
        gate_em = em_by_pkg.get("0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7") or {}
        baldur_em = em_by_pkg.get(BALDUR_PACKAGE_ID) or {}
        gq_ent = ea_all_by_id.get("greenqubyte") or {}
        sd_ent = ea_all_by_id.get("seedlot") or {}

        emerging_protocols_list = [
            {
                "id": "cyberperp-cplp",
                "name": "Cyberperp (CPLP Perps DEX)",
                "category": "DeFi / Perps DEX",
                "status": "verified_live",
                "packages": [
                    "0xfdccf09798b9265b5a774c2ecbe65a54dbd62ebd0f7645c35d53a2d0d9e9cf21",
                    "0x9ce7f6e1575d59241a4e9d8029ed527ec01e867bfb8639698c483b5757bcd079",
                ],
                "tx_all": int(cp_v2.get("txs_all") or 0) + int(cp_v1.get("txs_all") or 0),
                "tx_30d": int(cp_v2.get("txs_30d") or 0) + int(cp_v1.get("txs_30d") or 0),
                "first_seen_utc": min(
                    [x for x in (cp_v2.get("first_seen_utc"), cp_v1.get("first_seen_utc")) if x],
                    default=None,
                ),
                "last_seen_utc": max(
                    [x for x in (cp_v2.get("last_seen_utc"), cp_v1.get("last_seen_utc")) if x],
                    default=None,
                ),
                "summary": "Native Move LP-backed perps DEX (CyberLP/CPLP, LiquidityPool<VUSD>, BTC/ETH/IOTA pairs with Pyth VAAs) across v1 + active v2.",
            },
            {
                "id": "iota-foundation-gate",
                "name": "IOTA Foundation Gate (Cross-Chain Claim)",
                "category": "Cross-Chain / Infrastructure",
                "status": "verified_live",
                "packages": ["0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7"],
                "tx_all": int(gate_em.get("txs_all") or 0),
                "tx_30d": int(gate_em.get("txs_30d") or 0),
                "first_seen_utc": gate_em.get("first_seen_utc"),
                "last_seen_utc": gate_em.get("last_seen_utc"),
                "gate_state": (defi_direct_rpc or {}).get("if_gate"),
                "summary": "Admin-gated claim/payout contract launched Dec 16, 2026; treasury & admin wallets directly funded by IOTA Foundation Ops (0x2c906c6d...).",
            },
            {
                "id": "greenqubyte",
                "name": "GreenQubyte (Research Data Provenance)",
                "category": "Real-World / Shared Rail",
                "status": "verified_live_shared_rail",
                "packages": ["0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3"],
                "tx_all": int(gq_ent.get("tx_all") or 0),
                "tx_30d": int(gq_ent.get("tx_30d") or 0),
                "first_seen_utc": "2026-10-09T00:00:00Z",
                "last_seen_utc": gq_ent.get("last_active_utc"),
                "summary": "Scientific research-data provenance platform (greenqubyte.com) anchoring SHA-256 Merkle rollups over IOTA Notarization since Oct 9, 2026.",
            },
            {
                "id": "seedlot",
                "name": "Seedlot (Direct-Trade Coffee Provenance)",
                "category": "Real-World / Supply Chain",
                "status": "verified_live",
                "packages": ["0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79"],
                "tx_all": int(sd_ent.get("tx_all") or 0),
                "tx_30d": int(sd_ent.get("tx_30d") or 0),
                "first_seen_utc": "2026-04-19T00:00:00Z",
                "last_seen_utc": sd_ent.get("last_active_utc"),
                "summary": "14-module direct-trade coffee harvest provenance & Lake Toba IOTA Hierarchies federation (seedlot.io, 100% gas-sponsored).",
            },
            {
                "id": "idunn-staking",
                "name": "Idunn Staking (IDUNN & BALDUR LSTs)",
                "category": "DeFi / Liquid Staking",
                "status": "verified_live",
                "packages": [
                    IDUNN_CORE_PACKAGE_ID,
                    IDUNN_RULES_PACKAGE_ID,
                    BALDUR_PACKAGE_ID,
                    BALDUR_RULES_PACKAGE_ID,
                ],
                "tx_all": sum(
                    int((em_by_pkg.get(pk) or {}).get("txs_all") or 0)
                    for pk in (
                        IDUNN_CORE_PACKAGE_ID,
                        IDUNN_RULES_PACKAGE_ID,
                        BALDUR_PACKAGE_ID,
                        BALDUR_RULES_PACKAGE_ID,
                    )
                ),
                "tx_30d": sum(
                    int((em_by_pkg.get(pk) or {}).get("txs_30d") or 0)
                    for pk in (
                        IDUNN_CORE_PACKAGE_ID,
                        IDUNN_RULES_PACKAGE_ID,
                        BALDUR_PACKAGE_ID,
                        BALDUR_RULES_PACKAGE_ID,
                    )
                ),
                "first_seen_utc": min(
                    [
                        (em_by_pkg.get(pk) or {}).get("first_seen_utc")
                        for pk in (
                            IDUNN_CORE_PACKAGE_ID,
                            IDUNN_RULES_PACKAGE_ID,
                            BALDUR_PACKAGE_ID,
                            BALDUR_RULES_PACKAGE_ID,
                        )
                        if (em_by_pkg.get(pk) or {}).get("first_seen_utc")
                    ],
                    default="2026-11-29T00:00:00Z",
                ),
                "last_seen_utc": max(
                    [
                        (em_by_pkg.get(pk) or {}).get("last_seen_utc")
                        for pk in (
                            IDUNN_CORE_PACKAGE_ID,
                            IDUNN_RULES_PACKAGE_ID,
                            BALDUR_PACKAGE_ID,
                            BALDUR_RULES_PACKAGE_ID,
                        )
                        if (em_by_pkg.get(pk) or {}).get("last_seen_utc")
                    ],
                    default=None,
                ),
                "summary": "Immutable-core liquid staking protocol (idunnstaking.com; German operator Rico Hertwig / § 5 DDG) operating live IDUNN (Nov 29) & BALDUR (Dec 20) LST pools at 1% reward fee + 0.1% instant exit.",
            },
        ]

        defi_deep_dive = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "partial_today_excluded_utc": partial_today_utc_str,
            "unit": "IOTA",
            "iota_spot_usd": round(iota_px, 6) if iota_px > 0 else None,
            "btc_spot_usd": round(btc_px, 2) if btc_px > 0 else None,
            "usdt0_bridge": usdt0_bridge_deep,
            "pools_finance": pools_finance_deep,
            "virtue_money": virtue_deep,
            "lst_comparison": lst_comparison_deep,
            "echo_ibtc": echo_ibtc_deep,
            "emerging_ecosystem": {
                "iota_names": iota_names_stats,
                "protocols": emerging_protocols_list,
            },
        }

    return network_adoption, gas_sponsorship, defi_deep_dive, patches


def _build_wave4_enrichments(
    *,
    wave4_raw: dict[str, Any] | None,
    sentio_data: dict[str, Any] | None,
    rpc_data: dict[str, Any] | None,
    defi_direct_rpc: dict[str, Any] | None,
    pools_finance_nodes: list[dict[str, Any]] | None,
    binance_klines: dict[str, float] | None,
    price_source_label: str = "okx_IOTA-USDT_1Dutc_close",
    iota_names_rpc: dict[str, Any] | None,
    rm_rpc_markets: dict[str, dict[str, Any]] | None,
    entities_doc: dict[str, Any],
    cex_doc: dict[str, Any],
    genesis_whales_doc: dict[str, Any],
    genesis_whales_section: dict[str, Any] | None,
    network_adoption: dict[str, Any] | None,
    gas_sponsorship: dict[str, Any] | None,
    defi_deep_dive: dict[str, Any] | None,
    ref_price_usd: float | None,
    btc_ref_price_usd: float | None,
    last_complete_day_utc_str: str,
    partial_today_utc_str: str,
    known_addr_labels_ref: dict[str, tuple[str, str]] | None,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    """Assemble and attach all 9 Wave-4 Phase B datasets (v1.5.0) while preserving 100% Wave-1/2/3 compatibility."""
    sh_ok = bool(sentio_data and sentio_data.get("status") == "ok" and wave4_raw)
    iota_px = float(ref_price_usd or 0.0)
    btc_px = float(btc_ref_price_usd or 0.0)
    klines = binance_klines or {}
    sorted_kline_days = sorted(klines.keys())

    def _iota_px_for_day(d_str: str) -> float:
        if d_str in klines:
            return float(klines[d_str])
        # Nearest prior close fallback
        for kd in reversed(sorted_kline_days):
            if kd <= d_str:
                return float(klines[kd])
        return iota_px

    def _parse_move_name(raw_val: Any) -> str:
        if isinstance(raw_val, str):
            try:
                parsed = json.loads(raw_val)
            except Exception:  # noqa: BLE001
                parsed = raw_val
        else:
            parsed = raw_val
        if isinstance(parsed, dict):
            labels = parsed.get("labels") or (parsed.get("fields") or {}).get("labels") or []
            if isinstance(labels, list) and labels:
                return ".".join(reversed([str(x) for x in labels]))
        if isinstance(parsed, list) and parsed:
            return ".".join(reversed([str(x) for x in parsed]))
        return str(parsed or "").strip()

    # =========================================================================
    # 1. USDT0 Bridge Enrichment (top_bridgers + largest_transfers)
    # =========================================================================
    if defi_deep_dive and isinstance(defi_deep_dive.get("usdt0_bridge"), dict) and sh_ok:
        ub = defi_deep_dive["usdt0_bridge"]
        b_rows = wave4_raw.get("usdt0_bridgers_rows") or []
        tot_in_b = sum(float(r.get("in_usd") or 0.0) for r in b_rows)
        sorted_by_in = sorted(b_rows, key=lambda r: float(r.get("in_usd") or 0.0), reverse=True)
        top2_in = sum(float(r.get("in_usd") or 0.0) for r in sorted_by_in[:2])
        top5_in = sum(float(r.get("in_usd") or 0.0) for r in sorted_by_in[:5])
        rm_dep_notes = {
            "0xfbe69bdfce8006bc6637562ad0d6ca5cb92aaeabbc19e173a519c71e5d733a80": (
                "REAL Markets Direct Depositor (24 deposit_v2/WD TXs, net bal $0)",
                True,
            ),
            "0x8f681b1e75e4b573b99991b0e8fc337dcf0a012ef7fe0501fdc2ed6f17e493ad": (
                "REAL Markets Direct Depositor (9 deposit_v2 TXs, net bal $0)",
                True,
            ),
            "0x0ee4c80d32aa594427d899e80f0a3dc8228c98c7e443cced05af291a6f2a539f": (
                "Pools Finance IOTA/USDT0 Pool Creator",
                False,
            ),
        }
        top_bridgers_out: list[dict[str, Any]] = []
        for br in b_rows[:20]:
            uaddr = normalize_addr(br.get("user_address"))
            lbl, is_rm_dep = rm_dep_notes.get(uaddr, (None, False))
            if lbl is None and known_addr_labels_ref and uaddr in known_addr_labels_ref:
                lbl = known_addr_labels_ref[uaddr][0]
            top_bridgers_out.append(
                {
                    "user_address": uaddr,
                    "label": lbl,
                    "is_real_markets_depositor": is_rm_dep,
                    "in_tx": int(br.get("in_txs") or 0),
                    "in_usd": round(float(br.get("in_usd") or 0.0), 2),
                    "out_tx": int(br.get("out_txs") or 0),
                    "out_usd": round(float(br.get("out_usd") or 0.0), 2),
                    "net_usd": round(float(br.get("netflow_usd") or 0.0), 2),
                    "first_ts_utc": format_iso_utc(br.get("first_ts_utc")),
                    "last_ts_utc": format_iso_utc(br.get("last_ts_utc")),
                    "iotascan_url": f"https://iotascan.com/mainnet/account/{uaddr}",
                }
            )
        largest_in: list[dict[str, Any]] = []
        largest_out: list[dict[str, Any]] = []
        for lr in wave4_raw.get("usdt0_largest_rows") or []:
            direction = str(lr.get("direction") or "")
            dig = str(lr.get("digest") or "")
            uaddr = normalize_addr(lr.get("user_address"))
            peid = int(lr.get("peer_eid") or 0)
            rec = {
                "direction": direction,
                "digest": dig,
                "ts_utc": format_iso_utc(lr.get("ts_utc")),
                "user_address": uaddr,
                "peer_eid": peid,
                "chain_name": LZ_EID_NAMES.get(peid, f"LayerZero EID {peid}"),
                "amount_usd": round(float(lr.get("amount_usd") or 0.0), 2),
                "iotascan_url": f"https://iotascan.com/mainnet/tx/{dig}",
            }
            if direction == "in":
                largest_in.append(rec)
            else:
                largest_out.append(rec)
        largest_in.sort(key=lambda x: x["amount_usd"], reverse=True)
        largest_out.sort(key=lambda x: x["amount_usd"], reverse=True)
        ub["unique_users_all"] = len(b_rows)
        ub["top2_inbound_share_pct"] = round((top2_in / tot_in_b) * 100.0, 2) if tot_in_b > 0 else 0.0
        ub["top5_inbound_share_pct"] = round((top5_in / tot_in_b) * 100.0, 2) if tot_in_b > 0 else 0.0
        ub["attribution_note"] = (
            "Inbound bridgers extracted strictly from OFTReceivedEvent fields.to_address (not LayerZero executor tx sender); "
            "outbound bridgers extracted from OFTSentEvent fields.from_address."
        )
        ub["top_bridgers"] = top_bridgers_out
        ub["largest_transfers"] = largest_in + largest_out
        ub["largest_transfers_in"] = largest_in
        ub["largest_transfers_out"] = largest_out

    # =========================================================================
    # 2. Daily LST Exchange Rates (Swirl, TokenLabs, Idunn, Baldur) — needed for Pools pricing too!
    # =========================================================================
    swirl_daily_rates: list[dict[str, Any]] = []
    swirl_rate_by_day: dict[str, float] = {}
    swirl_nov_net = 0.0
    swirl_dec_net = 0.0
    swirl_all_staked = 0.0
    swirl_all_unstaked = 0.0
    swirl_exit_candidates: list[dict[str, Any]] = []

    if sh_ok:
        last_sw_rate = 1.0
        for r in wave4_raw.get("swirl_daily_rows") or []:
            d_str = str(r.get("day_utc") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            st_i = float(r.get("staked_iota") or 0.0)
            un_i = float(r.get("unstaked_iota") or 0.0)
            net_i = st_i - un_i
            swirl_all_staked += st_i
            swirl_all_unstaked += un_i
            if d_str.startswith("2026-11"):
                swirl_nov_net += net_i
                swirl_exit_candidates.append({"d": d_str, "net_iota": round(net_i, 2), "staked_iota": round(st_i, 2), "unstaked_iota": round(un_i, 2)})
            elif d_str.startswith("2026-12"):
                swirl_dec_net += net_i
                swirl_exit_candidates.append({"d": d_str, "net_iota": round(net_i, 2), "staked_iota": round(st_i, 2), "unstaked_iota": round(un_i, 2)})
            r_ev = r.get("rate_from_ratio_event")
            r_st = r.get("rate_from_stake")
            chosen_r: float | None = None
            for cand in (r_ev, r_st):
                if cand is not None:
                    fv = float(cand)
                    if math.isfinite(fv) and 0.95 <= fv <= 2.5:
                        chosen_r = fv
                        break
            if chosen_r is not None:
                last_sw_rate = chosen_r
            swirl_rate_by_day[d_str] = last_sw_rate
            swirl_daily_rates.append(
                {
                    "d": d_str,
                    "rate": round(last_sw_rate, 6),
                    "staked_iota": compact_num(st_i, 2),
                    "unstaked_iota": compact_num(un_i, 2),
                    "net_iota": compact_num(net_i, 2),
                }
            )

    tl_daily_rates: list[dict[str, Any]] = []
    tl_rate_by_day: dict[str, float] = {}
    tl_nov_net = 0.0
    tl_dec_net = 0.0
    if sh_ok:
        last_tl_rate = 1.0
        for r in wave4_raw.get("tokenlabs_daily_rows") or []:
            d_str = str(r.get("day_utc") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            st_i = float(r.get("staked_iota") or 0.0)
            un_i = float(r.get("unstaked_iota") or 0.0)
            net_i = st_i - un_i
            if d_str.startswith("2026-11"):
                tl_nov_net += net_i
            elif d_str.startswith("2026-12"):
                tl_dec_net += net_i
            r_v = r.get("rate_iota_per_viota")
            if r_v is not None:
                fv = float(r_v)
                if math.isfinite(fv) and 0.95 <= fv <= 2.5:
                    last_tl_rate = fv
            tl_rate_by_day[d_str] = last_tl_rate
            tl_daily_rates.append(
                {
                    "d": d_str,
                    "rate": round(last_tl_rate, 6),
                    "staked_iota": compact_num(st_i, 2),
                    "unstaked_iota": compact_num(un_i, 2),
                    "net_iota": compact_num(net_i, 2),
                }
            )

    # =========================================================================
    # 3. VUSD All-Time Daily Peg History (defi_deep_dive.vusd_peg_history)
    # =========================================================================
    vusd_daily_series: list[dict[str, Any]] = []
    vusd_usd_by_day: dict[str, float] = {}
    if sh_ok:
        pre_vals: list[float] = []
        post_vals: list[float] = []
        inc_low_usd: float | None = None
        trough_usd: float | None = None
        trough_day: str | None = None
        rec_high_usd: float | None = None
        rec_high_day: str | None = None
        for r in wave4_raw.get("vusd_peg_daily_rows") or []:
            d_str = str(r.get("day_utc") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            sw = int(r.get("swaps") or 0)
            iota_vol = float(r.get("iota_in") or 0.0) + float(r.get("iota_out") or 0.0)
            vusd_vol = float(r.get("vusd_in") or 0.0) + float(r.get("vusd_out") or 0.0)
            if vusd_vol <= 0 or iota_vol <= 0:
                continue
            vusd_in_iota = iota_vol / vusd_vol
            i_px = _iota_px_for_day(d_str)
            vusd_in_usd = vusd_in_iota * i_px if i_px > 0 else 0.0
            vol_usd = iota_vol * i_px if i_px > 0 else 0.0
            if not math.isfinite(vusd_in_usd) or vusd_in_usd <= 0:
                continue
            vusd_usd_by_day[d_str] = vusd_in_usd
            vusd_daily_series.append(
                {
                    "d": d_str,
                    "vusd_in_iota": round(vusd_in_iota, 4),
                    "iota_usd": round(i_px, 6),
                    "vusd_in_usd": round(vusd_in_usd, 4),
                    "swaps": sw,
                    "volume_usd": compact_num(vol_usd, 2),
                }
            )
            if d_str == "2026-08-28":
                inc_low_usd = round(vusd_in_usd, 4)
            if d_str < "2026-08-28" and vol_usd >= 50.0:
                pre_vals.append(vusd_in_usd)
            elif d_str >= "2026-08-29" and vol_usd >= 50.0:
                post_vals.append(vusd_in_usd)
                if trough_usd is None or vusd_in_usd < trough_usd:
                    trough_usd = vusd_in_usd
                    trough_day = d_str
                if rec_high_usd is None or vusd_in_usd > rec_high_usd:
                    rec_high_usd = vusd_in_usd
                    rec_high_day = d_str

        latest_v = vusd_daily_series[-1] if vusd_daily_series else {}
        vusd_peg_history = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "complete_utc_days_only": True,
            "pool_id": POOLS_IOTA_VUSD_POOL_ID,
            "pool_pair": "IOTA/VUSD",
            "price_source": price_source_label,
            "active_days": len(vusd_daily_series),
            "pre_depeg_avg_usd": round(sum(pre_vals) / len(pre_vals), 4) if pre_vals else None,
            "pre_depeg_days": len(pre_vals),
            "incident_date_utc": "2026-08-28",
            "incident_low_usd": inc_low_usd,
            "trough_usd": round(trough_usd, 4) if trough_usd is not None else None,
            "trough_date_utc": trough_day,
            "recovery_high_usd": round(rec_high_usd, 4) if rec_high_usd is not None else None,
            "recovery_high_date_utc": rec_high_day,
            "post_depeg_avg_usd": round(sum(post_vals) / len(post_vals), 4) if post_vals else None,
            "post_depeg_days": len(post_vals),
            "latest_date_utc": latest_v.get("d"),
            "latest_usd": latest_v.get("vusd_in_usd"),
            "latest_iota": latest_v.get("vusd_in_iota"),
            "usdt0_vusd_caveat": (
                "Direct USDT0/VUSD pool recorded only 33 micro-swaps ($1.96 total) and now holds 0/0 reserves; "
                f"all historical peg metrics use the primary IOTA/VUSD pool multiplied by geo-block-free daily close ({price_source_label})."
            ),
            "daily_series": vusd_daily_series,
        }
        if defi_deep_dive is not None:
            defi_deep_dive["vusd_peg_history"] = vusd_peg_history
            if isinstance(defi_deep_dive.get("virtue_money"), dict):
                defi_deep_dive["virtue_money"]["vusd_peg_history_stats"] = {
                    k: v for k, v in vusd_peg_history.items() if k != "daily_series"
                }

    # =========================================================================
    # 4. Pools Finance All-Time Volume Series & Price Audit
    # =========================================================================
    if defi_deep_dive and isinstance(defi_deep_dive.get("pools_finance"), dict) and sh_ok:
        pf_deep = defi_deep_dive["pools_finance"]
        # Map pool_id -> (sym_a, dec_a, sym_b, dec_b, pair)
        pool_meta_by_id: dict[str, tuple[str, int, str, int, str]] = {}
        dec_map = {"IOTA": 9, "stIOTA": 9, "vIOTA": 9, "USDT0": 6, "VUSD": 6, "iBTC": 10, "CYB": 6, "BRA": 6, "IRT": 9, "IOTAL": 9, "TLN": 9}
        for pro in pf_deep.get("pools") or []:
            sa = str(pro.get("coin_a_symbol") or "")
            sb = str(pro.get("coin_b_symbol") or "")
            pool_meta_by_id[normalize_addr(pro.get("pool_id"))] = (
                sa,
                dec_map.get(sa, 9),
                sb,
                dec_map.get(sb, 9),
                str(pro.get("pair") or f"{sa}/{sb}"),
            )

        def _weekly_avg_px(wk_monday: str) -> dict[str, float]:
            try:
                m_dt = datetime.strptime(wk_monday, "%Y-%m-%d").date()
            except ValueError:
                return {"USDT0": 1.0, "IOTA": iota_px, "stIOTA": iota_px * 1.15, "vIOTA": iota_px * 1.05, "VUSD": 0.6, "iBTC": btc_px}
            days7 = [(m_dt + timedelta(days=i)).strftime("%Y-%m-%d") for i in range(7)]
            i_vals = [_iota_px_for_day(d) for d in days7 if d < partial_today_utc_str]
            i_avg = (sum(i_vals) / len(i_vals)) if i_vals else iota_px
            sw_vals = [swirl_rate_by_day[d] for d in days7 if d in swirl_rate_by_day]
            if not sw_vals and swirl_rate_by_day:
                prior_sw = [swirl_rate_by_day[k] for k in sorted(swirl_rate_by_day) if k <= wk_monday]
                sw_r = prior_sw[-1] if prior_sw else 1.0
            else:
                sw_r = (sum(sw_vals) / len(sw_vals)) if sw_vals else 1.0
            tl_vals = [tl_rate_by_day[d] for d in days7 if d in tl_rate_by_day]
            if not tl_vals and tl_rate_by_day:
                prior_tl = [tl_rate_by_day[k] for k in sorted(tl_rate_by_day) if k <= wk_monday]
                tl_r = prior_tl[-1] if prior_tl else 1.0
            else:
                tl_r = (sum(tl_vals) / len(tl_vals)) if tl_vals else 1.0
            v_vals = [vusd_usd_by_day[d] for d in days7 if d in vusd_usd_by_day]
            if not v_vals:
                v_avg = 1.0 if wk_monday < "2026-08-24" else 0.59
            else:
                v_avg = sum(v_vals) / len(v_vals)
            return {
                "USDT0": 1.0,
                "IOTA": i_avg,
                "stIOTA": i_avg * sw_r,
                "vIOTA": i_avg * tl_r,
                "VUSD": v_avg,
                "iBTC": btc_px if btc_px > 0 else 65000.0,
            }

        prio_order = ("USDT0", "IOTA", "stIOTA", "vIOTA", "VUSD", "iBTC")
        wk_acc: dict[str, dict[str, Any]] = {}
        pool_all_acc: dict[str, dict[str, Any]] = {}
        wk_px_cache: dict[str, dict[str, float]] = {}

        for wr in wave4_raw.get("pools_weekly_rows") or []:
            wk = str(wr.get("week_utc") or "")
            pid = normalize_addr(wr.get("pool_id"))
            sw = int(wr.get("swaps") or 0)
            swp = int(wr.get("swappers") or 0)
            if not wk or not pid:
                continue
            sa, dec_a, sb, dec_b, pair_lbl = pool_meta_by_id.get(pid, ("A", 9, "B", 9, pid[:10]))
            if wk not in wk_px_cache:
                wk_px_cache[wk] = _weekly_avg_px(wk)
            px_map = wk_px_cache[wk]
            a_tok = (float(wr.get("a_in") or 0.0) + float(wr.get("a_out") or 0.0)) / (10**dec_a)
            b_tok = (float(wr.get("b_in") or 0.0) + float(wr.get("b_out") or 0.0)) / (10**dec_b)
            # One-sided USD valuation prioritizing highest-integrity pricing leg
            vol_usd = 0.0
            pa_rank = prio_order.index(sa) if sa in prio_order else 99
            pb_rank = prio_order.index(sb) if sb in prio_order else 99
            if pa_rank <= pb_rank and sa in px_map:
                vol_usd = a_tok * px_map[sa]
            elif sb in px_map:
                vol_usd = b_tok * px_map[sb]

            wb = wk_acc.setdefault(wk, {"week_utc": wk, "swaps": 0, "swappers": 0, "volume_usd": 0.0})
            wb["swaps"] += sw
            wb["swappers"] += swp
            wb["volume_usd"] += vol_usd

            pb = pool_all_acc.setdefault(pid, {"pool_id": pid, "pair": pair_lbl, "swaps_all": 0, "volume_usd_all": 0.0})
            pb["swaps_all"] += sw
            pb["volume_usd_all"] += vol_usd

        pf_all_vol = sum(v["volume_usd_all"] for v in pool_all_acc.values())
        pf_all_swaps = sum(v["swaps_all"] for v in pool_all_acc.values())
        pf_weekly_series = [
            {
                "week_utc": wk,
                "swaps": rec["swaps"],
                "swappers": rec["swappers"],
                "volume_usd": compact_num(rec["volume_usd"], 2),
            }
            for wk, rec in sorted(wk_acc.items())
        ]
        pf_by_pool_all = [
            {
                "pool_id": rec["pool_id"],
                "pair": rec["pair"],
                "swaps_all": rec["swaps_all"],
                "volume_usd_all": round(rec["volume_usd_all"], 2),
                "share_pct": round((rec["volume_usd_all"] / pf_all_vol) * 100.0, 2) if pf_all_vol > 0 else 0.0,
            }
            for rec in sorted(pool_all_acc.values(), key=lambda x: x["volume_usd_all"], reverse=True)
        ]
        # Price Audit (AMM Spot vs CEX / Protocol Reference)
        sw_rate_live = float(((defi_direct_rpc or {}).get("swirl") or {}).get("exchange_rate_iota_per_stiota") or 1.0)
        tl_rate_live = float(((defi_direct_rpc or {}).get("tokenlabs") or {}).get("exchange_rate_iota_per_viota") or 1.0)
        price_audit: list[dict[str, Any]] = []
        for pro in pf_deep.get("pools") or []:
            if pro.get("spot_price_label") and pro.get("peg_deviation_pct") is not None:
                pair_s = str(pro["pair"])
                if "VUSD" in pair_s:
                    ref_lbl = "$1.0000 par"
                elif pair_s == "IOTA/USDT0":
                    ref_lbl = f"CEX spot ${iota_px:.5f}"
                elif pair_s == "IOTA/stIOTA":
                    ref_lbl = f"Protocol {sw_rate_live:.5f} IOTA"
                elif pair_s == "IOTA/vIOTA":
                    ref_lbl = f"Protocol {tl_rate_live:.5f} IOTA"
                elif pair_s == "stIOTA/vIOTA":
                    ref_lbl = f"Fair ratio {(sw_rate_live / tl_rate_live):.5f} vIOTA" if tl_rate_live > 0 else "Fair ratio"
                else:
                    ref_lbl = "Reference"
                price_audit.append(
                    {
                        "pool_id": pro["pool_id"],
                        "pair": pair_s,
                        "amm_spot_label": pro["spot_price_label"],
                        "reference_label": ref_lbl,
                        "deviation_pct": pro["peg_deviation_pct"],
                        "mtm_tvl_usd": pro["mtm_tvl_usd"],
                        "swaps_30d": pro["swaps_30d"],
                    }
                )

        pf_deep["total_volume_all_time_usd"] = round(pf_all_vol, 2)
        pf_deep["total_swaps_all_time"] = pf_all_swaps
        pf_deep["all_time_price_source"] = price_source_label
        pf_deep["all_time_date_range_utc"] = (
            [pf_weekly_series[0]["week_utc"], last_complete_day_utc_str] if pf_weekly_series else []
        )
        pf_deep["all_time_volume_series"] = pf_weekly_series
        pf_deep["by_pool_all_time"] = pf_by_pool_all
        pf_deep["price_audit"] = price_audit

    # =========================================================================
    # 5. REAL Markets Deep Forensics (sentio_historical.real_markets_forensics)
    # =========================================================================
    if sh_ok and isinstance(sentio_data.get("real_markets_forensics"), dict):
        rmf = sentio_data["real_markets_forensics"]
        rm_rpc = rm_rpc_markets or {}

        # Daily liquidations & key calls from RM-3
        liq_by_day: Counter[str] = Counter()
        dep_by_day: Counter[str] = Counter()
        wd_req_by_day: Counter[str] = Counter()
        wd_proc_by_day: Counter[str] = Counter()
        for kr in wave4_raw.get("rm_key_calls_rows") or []:
            d_str = str(kr.get("day_utc") or "")
            if not d_str or d_str >= partial_today_utc_str:
                continue
            fn = str(kr.get("function") or "")
            txc = int(kr.get("txs") or 0)
            if fn in ("liquidate", "partial_liquidate", "backstop_liquidate"):
                liq_by_day[d_str] += txc
            elif fn == "deposit_v2":
                dep_by_day[d_str] += txc
            elif fn == "request_withdrawal":
                wd_req_by_day[d_str] += txc
            elif fn == "process_withdrawal":
                wd_proc_by_day[d_str] += txc

        rm_day_acc: dict[str, dict[str, Any]] = {}
        rm_mkt_acc: dict[str, dict[str, Any]] = {}
        rm_wk_acc: dict[str, dict[str, Any]] = {}
        all_rm_accts_from_chunks: set[str] = set()

        for tr in wave4_raw.get("rm_trade_chunk_rows") or []:
            d_str = str(tr.get("day_utc") or "")
            mid = normalize_addr(tr.get("market_id"))
            if not d_str or d_str >= partial_today_utc_str or not mid:
                continue
            fills = int(tr.get("fill_rows") or 0)
            txs = int(tr.get("trade_txs") or 0)
            vol = float(tr.get("total_vol_usd") or 0.0)
            ex_top2 = float(tr.get("ex_top2_notional_approx_usd") or 0.0)
            fee = float(tr.get("net_fee_usd") or 0.0)
            liq_f = int(tr.get("liq_fills") or 0)
            k4_f = int(tr.get("kind4_fills") or 0)
            min_p = float(tr.get("min_px") or 0.0)
            max_p = float(tr.get("max_px") or 0.0)
            accts = [normalize_addr(a) for a in (tr.get("accounts_arr") or []) if a]
            all_rm_accts_from_chunks.update(accts)

            # Day bucket
            db = rm_day_acc.setdefault(
                d_str,
                {
                    "fills": 0,
                    "trade_txs": 0,
                    "vol": 0.0,
                    "ex_top2": 0.0,
                    "fee": 0.0,
                    "liq_fills": 0,
                    "kind4_fills": 0,
                    "accts": set(),
                },
            )
            db["fills"] += fills
            db["trade_txs"] += txs
            db["vol"] += vol
            db["ex_top2"] += ex_top2
            db["fee"] += fee
            db["liq_fills"] += liq_f
            db["kind4_fills"] += k4_f
            db["accts"].update(accts)

            # Week bucket (Monday UTC)
            dt_d = datetime.strptime(d_str, "%Y-%m-%d").date()
            wk_str = (dt_d - timedelta(days=dt_d.weekday())).strftime("%Y-%m-%d")
            wb = rm_wk_acc.setdefault(wk_str, {"fills": 0, "vol": 0.0, "ex_top2": 0.0, "fee": 0.0, "liq_fills": 0})
            wb["fills"] += fills
            wb["vol"] += vol
            wb["ex_top2"] += ex_top2
            wb["fee"] += fee
            wb["liq_fills"] += liq_f

            # Market bucket
            mb = rm_mkt_acc.setdefault(
                mid,
                {
                    "fills": 0,
                    "trade_txs": 0,
                    "vol": 0.0,
                    "ex_top2": 0.0,
                    "fee": 0.0,
                    "liq_fills": 0,
                    "kind4_fills": 0,
                    "min_px": None,
                    "max_px": None,
                    "first_day": d_str,
                    "last_day": d_str,
                    "accts": set(),
                },
            )
            mb["fills"] += fills
            mb["trade_txs"] += txs
            mb["vol"] += vol
            mb["ex_top2"] += ex_top2
            mb["fee"] += fee
            mb["liq_fills"] += liq_f
            mb["kind4_fills"] += k4_f
            mb["accts"].update(accts)
            if d_str < mb["first_day"]:
                mb["first_day"] = d_str
            if d_str > mb["last_day"]:
                mb["last_day"] = d_str
            if min_p > 0 and (mb["min_px"] is None or min_p < mb["min_px"]):
                mb["min_px"] = min_p
            if max_p > 0 and (mb["max_px"] is None or max_p > mb["max_px"]):
                mb["max_px"] = max_p

        rm_tot_fills_all = sum(m["fills"] for m in rm_mkt_acc.values())
        rm_tot_txs_all = sum(m["trade_txs"] for m in rm_mkt_acc.values())
        rm_tot_vol_all = sum(m["vol"] for m in rm_mkt_acc.values())
        rm_tot_ex2_all = sum(m["ex_top2"] for m in rm_mkt_acc.values())
        rm_tot_fee_all = sum(m["fee"] for m in rm_mkt_acc.values())
        rm_tot_liq_txs = sum(liq_by_day.values())

        # Live RPC FeePot sum across primary markets
        live_feepot_primary_sum = sum(
            float(v["live_feepot_usd"])
            for v in rm_rpc.values()
            if v.get("instance") == "primary" and v.get("live_feepot_usd") is not None
        )

        # Daily series (all-time, ~85 rows)
        rm_daily_all_series: list[dict[str, Any]] = []
        for d_str in sorted(rm_day_acc.keys()):
            db = rm_day_acc[d_str]
            vol_d = db["vol"]
            fee_d = db["fee"]
            rm_daily_all_series.append(
                {
                    "d": d_str,
                    "fills": db["fills"],
                    "trade_txs": db["trade_txs"],
                    "notional_usd": compact_num(vol_d, 2),
                    "non_top2_side_pct": round((db["ex_top2"] / vol_d) * 100.0, 2) if vol_d > 0 else 0.0,
                    "fee_usd": compact_num(fee_d, 2),
                    "fee_bps": round((fee_d / vol_d) * 10000.0, 2) if vol_d > 0 else 0.0,
                    "active_accounts": len(db["accts"]),
                    "liquidations_tx": int(liq_by_day.get(d_str, 0)),
                    "is_v7_cutover": d_str == "2026-12-17",
                }
            )

        rm_weekly_all_series = [
            {
                "week_utc": wk,
                "fills": wb["fills"],
                "notional_usd": compact_num(wb["vol"], 2),
                "non_top2_side_pct": round((wb["ex_top2"] / wb["vol"]) * 100.0, 2) if wb["vol"] > 0 else 0.0,
                "fee_usd": compact_num(wb["fee"], 2),
                "fee_bps": round((wb["fee"] / wb["vol"]) * 10000.0, 2) if wb["vol"] > 0 else 0.0,
                "liq_fills": wb["liq_fills"],
            }
            for wk, wb in sorted(rm_wk_acc.items())
        ]

        # Markets breakdown (all 13 primary + secondary staging)
        markets_breakdown: list[dict[str, Any]] = []
        nvda_day1_vol = 0.0
        for mid, mb in sorted(rm_mkt_acc.items(), key=lambda kv: kv[1]["vol"], reverse=True):
            rpc_m = rm_rpc.get(mid) or {}
            sym = rpc_m.get("symbol") or RM_PRIMARY_KNOWN_MARKETS.get(mid) or f"{mid[:10]}..."
            vol_m = mb["vol"]
            fills_m = mb["fills"]
            fee_m = mb["fee"]
            if sym == "NVDA-USDT":
                nvda_day1_vol = round(vol_m, 2)
            markets_breakdown.append(
                {
                    "instance": "primary",
                    "symbol": sym,
                    "market_id": mid,
                    "quote_unit": rpc_m.get("quote_unit") or "USDT",
                    "fills": fills_m,
                    "share_pct": round((fills_m / rm_tot_fills_all) * 100.0, 2) if rm_tot_fills_all > 0 else 0.0,
                    "trade_txs": mb["trade_txs"],
                    "unique_accounts": len(mb["accts"]),
                    "notional_usd": round(vol_m, 2),
                    "vol_share_pct": round((vol_m / rm_tot_vol_all) * 100.0, 2) if rm_tot_vol_all > 0 else 0.0,
                    "non_top2_side_pct": round((mb["ex_top2"] / vol_m) * 100.0, 2) if vol_m > 0 else 0.0,
                    "fee_usd": round(fee_m, 2),
                    "eff_fee_bps": round((fee_m / vol_m) * 10000.0, 2) if vol_m > 0 else 0.0,
                    "live_feepot_usd": rpc_m.get("live_feepot_usd"),
                    "avg_trade_usd": round(vol_m / (fills_m / 2.0), 2) if fills_m > 0 else 0.0,
                    "min_price_usd": round(mb["min_px"], 4) if mb["min_px"] is not None else None,
                    "max_price_usd": round(mb["max_px"], 4) if mb["max_px"] is not None else None,
                    "liq_fills": mb["liq_fills"],
                    "first_seen_utc": mb["first_day"],
                    "last_seen_utc": mb["last_day"],
                    "iotascan_url": f"https://iotascan.com/mainnet/object/{mid}",
                }
            )

        # Secondary staging market(s)
        sec_staging_obj: dict[str, Any] = {"symbol": "BTC-USDT", "steady_tx_per_day": 2880}
        for sr in wave4_raw.get("rm_sec_summary_rows") or []:
            smid = normalize_addr(sr.get("market_id"))
            rpc_sm = rm_rpc.get(smid) or {}
            ssym = rpc_sm.get("symbol") or RM_SECONDARY_KNOWN_MARKETS.get(smid) or "BTC-USDT"
            sec_fills = int(sr.get("fill_events") or 0)
            sec_txs = int(sr.get("trade_txs") or 0)
            sec_accts = int(sr.get("unique_accounts") or 0)
            sec_f_utc = format_iso_utc(sr.get("first_ts"))
            sec_l_utc = format_iso_utc(sr.get("last_ts"))
            sec_staging_obj = {
                "symbol": ssym,
                "market_id": smid,
                "fills_all": sec_fills,
                "trade_txs_all": sec_txs,
                "unique_accounts": sec_accts,
                "active_days": int(sr.get("active_days") or 0),
                "steady_tx_per_day": 2880,
                "live_feepot_usd": rpc_sm.get("live_feepot_usd"),
                "first_seen_utc": (sec_f_utc or "")[:10] or None,
                "last_seen_utc": (sec_l_utc or "")[:10] or None,
            }
            markets_breakdown.append(
                {
                    "instance": "secondary_staging",
                    "symbol": ssym,
                    "market_id": smid,
                    "quote_unit": rpc_sm.get("quote_unit") or "USDT",
                    "fills": sec_fills,
                    "share_pct": 100.0,
                    "trade_txs": sec_txs,
                    "unique_accounts": sec_accts,
                    "notional_usd": None,
                    "vol_share_pct": None,
                    "non_top2_side_pct": None,
                    "fee_usd": None,
                    "eff_fee_bps": None,
                    "live_feepot_usd": rpc_sm.get("live_feepot_usd"),
                    "avg_trade_usd": None,
                    "min_price_usd": round(float(sr.get("min_px") or 0.0), 4),
                    "max_price_usd": round(float(sr.get("max_px") or 0.0), 4),
                    "liq_fills": 0,
                    "first_seen_utc": (sec_f_utc or "")[:10] or None,
                    "last_seen_utc": (sec_l_utc or "")[:10] or None,
                    "iotascan_url": f"https://iotascan.com/mainnet/object/{smid}",
                }
            )

        # Top trading accounts + v7 anomaly summary
        rm_accts_rows = wave4_raw.get("rm_accounts_rows") or []
        unique_trading_accts = len(rm_accts_rows) or len(all_rm_accts_from_chunks)
        top_accts_out: list[dict[str, Any]] = []
        top2_fills = 0
        for ar in rm_accts_rows[:15]:
            aid = normalize_addr(ar.get("account_id"))
            fev = int(ar.get("fill_events") or 0)
            if aid in RM_TOP2_HALTED_ACCOUNTS:
                top2_fills += fev
            top_accts_out.append(
                {
                    "account_id": aid,
                    "fill_events": fev,
                    "share_pct": round((fev / rm_tot_fills_all) * 100.0, 2) if rm_tot_fills_all > 0 else 0.0,
                    "markets_traded": int(ar.get("markets_traded") or 0),
                    "active_days": int(ar.get("active_days") or 0),
                    "first_ts_utc": format_iso_utc(ar.get("first_ts")),
                    "last_ts_utc": format_iso_utc(ar.get("last_ts")),
                    "halted_at_v7": aid in RM_TOP2_HALTED_ACCOUNTS,
                }
            )

        pre_v7_days = [r for r in rm_daily_all_series if "2026-12-10" <= r["d"] <= "2026-12-16"]
        post_v7_days = [r for r in rm_daily_all_series if r["d"] >= "2026-12-18"]
        pre_v7_avg_fills = round(sum(r["fills"] for r in pre_v7_days) / len(pre_v7_days), 1) if pre_v7_days else 0.0
        post_v7_avg_fills = round(sum(r["fills"] for r in post_v7_days) / len(post_v7_days), 1) if post_v7_days else 0.0
        fills_drop_pct = round(((post_v7_avg_fills / pre_v7_avg_fills) - 1.0) * 100.0, 2) if pre_v7_avg_fills > 0 else 0.0
        pre_v7_vol_s = sum(float(r["notional_usd"]) for r in pre_v7_days)
        pre_v7_fee_s = sum(float(r["fee_usd"]) for r in pre_v7_days)
        post_v7_vol_s = sum(float(r["notional_usd"]) for r in post_v7_days)
        post_v7_fee_s = sum(float(r["fee_usd"]) for r in post_v7_days)
        pre_v7_bps = round((pre_v7_fee_s / pre_v7_vol_s) * 10000.0, 2) if pre_v7_vol_s > 0 else 0.0
        post_v7_bps = round((post_v7_fee_s / post_v7_vol_s) * 10000.0, 2) if post_v7_vol_s > 0 else 0.0
        fee_mult = round(post_v7_bps / pre_v7_bps, 2) if pre_v7_bps > 0 else None
        top2_fill_share = round((top2_fills / rm_tot_fills_all) * 100.0, 2) if rm_tot_fills_all > 0 else 0.0
        top2_notional_share = (
            round(max(0.0, 100.0 - ((rm_tot_ex2_all / rm_tot_vol_all) * 100.0)), 2)
            if rm_tot_vol_all > 0
            else 0.0
        )
        dec21_row = next((r for r in rm_daily_all_series if r["d"] == "2026-12-21"), None)
        v7_anomaly_summary = {
            "cutover_utc": "2026-12-17T13:07:53Z",
            "halted_accounts": list(RM_TOP2_HALTED_ACCOUNTS),
            "halted_accounts_fill_share_pct": top2_fill_share,
            "halted_accounts_notional_share_pct": top2_notional_share,
            "pre_v7_window_utc": ["2026-12-10", "2026-12-16"],
            "post_v7_window_utc": [post_v7_days[0]["d"], post_v7_days[-1]["d"]] if post_v7_days else [],
            "pre_v7_avg_daily_fills": pre_v7_avg_fills,
            "post_v7_avg_daily_fills": post_v7_avg_fills,
            "fills_drop_pct": fills_drop_pct,
            "pre_v7_fee_bps": pre_v7_bps,
            "post_v7_fee_bps": post_v7_bps,
            "fee_yield_multiplier": fee_mult,
            "dec21_active_accounts": dec21_row["active_accounts"] if dec21_row else None,
            "nvda_launch_utc": "2026-12-21",
            "nvda_day1_vol_usd": nvda_day1_vol,
            "summary": (
                f"Two automated accounts ({RM_TOP2_HALTED_ACCOUNTS[0][:10]}..., {RM_TOP2_HALTED_ACCOUNTS[1][:10]}...) "
                f"generated {top2_fill_share}% of all-time fills (~$12 avg trade, {top2_notional_share}% of dollar notional) "
                f"and halted simultaneously at the Dec 17 v7 upgrade. Daily fills dropped {abs(fills_drop_pct):.1f}%, while "
                f"effective fee yield jumped {fee_mult or 0:.1f}x ({pre_v7_bps} -> {post_v7_bps} bps) and active accounts hit "
                f"{(dec21_row or {}).get('active_accounts', 0)} on Dec 21 with NVDA-USDT launching at ${nvda_day1_vol:,.0f} Day-1 volume."
            ),
        }

        rmf["all_time_date_range_utc"] = (
            [rm_daily_all_series[0]["d"], rm_daily_all_series[-1]["d"]] if rm_daily_all_series else []
        )
        rmf["primary_markets_count"] = len(rm_mkt_acc)
        rmf["total_fills_all_time"] = rm_tot_fills_all
        rmf["total_trade_txs_all_time"] = rm_tot_txs_all
        rmf["total_notional_usd_all_time"] = round(rm_tot_vol_all, 2)
        rmf["total_net_fees_usd_all_time"] = round(rm_tot_fee_all, 2)
        rmf["live_feepot_usd"] = round(live_feepot_primary_sum, 2) if live_feepot_primary_sum > 0 else None
        rmf["unique_trading_accounts"] = unique_trading_accts
        rmf["liquidations_all_time"] = rm_tot_liq_txs
        rmf["deposits_all_time_tx"] = sum(dep_by_day.values())
        rmf["withdraw_requests_all_time_tx"] = sum(wd_req_by_day.values())
        rmf["withdraw_processed_all_time_tx"] = sum(wd_proc_by_day.values())
        rmf["open_interest_note"] = (
            "REAL Markets Market structs omit aggregate live Open Interest on-chain; one-sided notional USD volume is "
            "reconstructed from consecutive revision deltas on Traded.open_contracts (reconciling within ~3% of live RPC FeePot)."
        )
        rmf["v7_anomaly_summary"] = v7_anomaly_summary
        rmf["markets_breakdown"] = markets_breakdown
        rmf["all_time_daily_series"] = rm_daily_all_series
        rmf["all_time_weekly_series"] = rm_weekly_all_series
        rmf["top_trading_accounts"] = top_accts_out
        rmf["secondary_staging"] = sec_staging_obj

    # =========================================================================
    # 6. LST Staking Analytics (defi_deep_dive.lst_staking_analytics)
    # =========================================================================
    if defi_deep_dive is not None:
        sw_rpc = (defi_direct_rpc or {}).get("swirl") or {}
        tl_rpc = (defi_direct_rpc or {}).get("tokenlabs") or {}
        idunn_rpc_blk = (defi_direct_rpc or {}).get("idunn_staking") or {}
        idunn_p = dict(idunn_rpc_blk.get("idunn") or {})
        baldur_p = dict(idunn_rpc_blk.get("baldur") or {})
        sw_rate_now = float(sw_rpc.get("exchange_rate_iota_per_stiota") or 1.0)
        tl_rate_now = float(tl_rpc.get("exchange_rate_iota_per_viota") or 1.0)

        for p_item in (idunn_p, baldur_p):
            if p_item:
                t_i = float(p_item.get("total_staked_iota") or 0.0)
                p_item["tvl_usd"] = round(t_i * iota_px, 2) if iota_px > 0 else None

        comb_idunn_iota = float(idunn_p.get("total_staked_iota") or 0.0) + float(baldur_p.get("total_staked_iota") or 0.0)
        sw_rem_iota = float(sw_rpc.get("underlying_iota") or 0.0)

        # Idunn + Baldur complete-UTC-day daily net flows & exchange rates from Sentio events (< partial_today_utc_str)
        idunn_daily_pts: list[dict[str, Any]] = []
        baldur_daily_pts: list[dict[str, Any]] = []
        idunn_ev_summary: dict[str, int] = defaultdict(int)
        baldur_ev_summary: dict[str, int] = defaultdict(int)
        ib_by_pool_day: dict[str, dict[str, dict[str, Any]]] = {"idunn": {}, "baldur": {}}
        if sh_ok:
            for er in wave4_raw.get("idunn_baldur_ev_rows") or []:
                d_str = str(er.get("day_utc") or "")
                pkey = str(er.get("pool_key") or "idunn")
                if not d_str or d_str >= partial_today_utc_str or pkey not in ib_by_pool_day:
                    continue
                ev_acc = baldur_ev_summary if pkey == "baldur" else idunn_ev_summary
                ev_acc["Deposited"] += int(er.get("deposit_txs") or 0)
                ev_acc["WithdrawnOrExited"] += int(er.get("unstake_txs") or 0)
                ev_acc["RateUpdated"] += int(er.get("rate_events") or 0)
                ev_acc["ValidatorChanged"] += int(er.get("validator_changed_events") or 0)
                ev_acc["StakingRequestEvent"] += int(er.get("staking_req_events") or 0)
                ev_acc["UnstakingRequestEvent"] += int(er.get("unstaking_req_events") or 0)
                ib_by_pool_day[pkey][d_str] = {
                    "staked_iota": float(er.get("staked_iota") or 0.0),
                    "unstaked_iota": float(er.get("unstaked_iota") or 0.0),
                    "rate_ev": er.get("rate_from_event"),
                    "rate_dep": er.get("rate_from_deposit"),
                }

        def _build_ib_daily_series(pkey: str, launch_ymd: str) -> tuple[list[dict[str, Any]], float]:
            dmap = ib_by_pool_day.get(pkey) or {}
            start_d = min([launch_ymd] + list(dmap.keys())) if dmap else launch_ymd
            if start_d > last_complete_day_utc_str:
                return [], 0.0
            last_r = 1.0
            cum_net = 0.0
            series_out: list[dict[str, Any]] = []
            for d_str in _date_list_inclusive(start_d, last_complete_day_utc_str):
                rec = dmap.get(d_str)
                st_i = float(rec["staked_iota"]) if rec else 0.0
                un_i = float(rec["unstaked_iota"]) if rec else 0.0
                net_i = st_i - un_i
                cum_net += net_i
                if rec:
                    for cand in (rec.get("rate_ev"), rec.get("rate_dep")):
                        if cand is not None:
                            fv = float(cand)
                            if math.isfinite(fv) and 0.95 <= fv <= 2.5:
                                last_r = fv
                                break
                series_out.append(
                    {
                        "d": d_str,
                        "rate": round(last_r, 6),
                        "staked_iota": compact_num(st_i, 2),
                        "unstaked_iota": compact_num(un_i, 2),
                        "net_iota": compact_num(net_i, 2),
                    }
                )
            return series_out, round(cum_net, 2)

        idunn_daily_pts, idunn_cum_net = _build_ib_daily_series("idunn", IDUNN_LAUNCH_DATE_UTC)
        baldur_daily_pts, baldur_cum_net = _build_ib_daily_series("baldur", BALDUR_LAUNCH_DATE_UTC)
        if idunn_p:
            idunn_p["cumulative_net_flow_complete_days_iota"] = idunn_cum_net
        if baldur_p:
            baldur_p["cumulative_net_flow_complete_days_iota"] = baldur_cum_net

        # Swirl Admin events (OperatorCapTransferred, PausedEvent, FeeCollectedEvent)
        swirl_op_transfers: list[dict[str, Any]] = []
        swirl_paused_events: list[dict[str, Any]] = []
        swirl_fees_collected_iota = 0.0
        swirl_fees_collected_count = 0
        if sh_ok:
            for ar in wave4_raw.get("swirl_admin_rows") or []:
                etype = str(ar.get("type") or "")
                raw_f = ar.get("fields")
                try:
                    pf = json.loads(raw_f) if isinstance(raw_f, str) else (raw_f or {})
                except Exception:  # noqa: BLE001
                    pf = {}
                if etype.endswith("::OperatorCapTransferred"):
                    swirl_op_transfers.append(
                        {
                            "ts_utc": format_iso_utc(ar.get("ts_utc")),
                            "digest": str(ar.get("digest") or ""),
                            "from": normalize_addr(pf.get("from") or pf.get("old_owner") or pf.get("previous_owner")),
                            "to": normalize_addr(pf.get("to") or pf.get("new_owner") or pf.get("recipient")),
                        }
                    )
                elif etype.endswith("::PausedEvent"):
                    swirl_paused_events.append(
                        {
                            "ts_utc": format_iso_utc(ar.get("ts_utc")),
                            "digest": str(ar.get("digest") or ""),
                            "fields": pf,
                        }
                    )
                elif etype.endswith("::FeeCollectedEvent"):
                    swirl_fees_collected_count += 1
                    amt = pf.get("amount") or pf.get("fee_amount") or pf.get("value") or 0
                    swirl_fees_collected_iota += to_iota(amt)

        swirl_exit_candidates.sort(key=lambda x: x["net_iota"])
        swirl_sunset = {
            "paused_onchain": bool(sw_rpc.get("paused", False)),
            "checked_at_utc": sw_rpc.get("checked_at_utc"),
            "remaining_underlying_iota": round(sw_rem_iota, 2),
            "remaining_tvl_usd": round(sw_rem_iota * iota_px, 2) if iota_px > 0 else None,
            "nov_2026_net_iota": round(swirl_nov_net, 2),
            "dec_2026_net_iota": round(swirl_dec_net, 2),
            "nov_dec_net_outflow_iota": round(swirl_nov_net + swirl_dec_net, 2),
            "tokenlabs_nov_dec_net_inflow_iota": round(tl_nov_net + tl_dec_net, 2),
            "all_time_staked_iota": round(swirl_all_staked, 2),
            "all_time_unstaked_iota": round(swirl_all_unstaked, 2),
            "all_time_fees_collected_iota": round(swirl_fees_collected_iota, 2),
            "all_time_fees_collected_count": swirl_fees_collected_count,
            "operator_cap_transfers": swirl_op_transfers,
            "paused_events": swirl_paused_events,
            "peak_exit_days": swirl_exit_candidates[:6],
            "press_vs_onchain_note": (
                "Live Swirl contract 0x02d641d7... remains paused=false on-chain, while enduring -97.9M+ IOTA in "
                "Nov-Dec 2026 outflows (~6.2M IOTA left). Third-party press reports cite Dec 23, 2026 stIOTA discontinuation "
                "(no static banner found yet on swirlstake.com)."
            ),
            "iota_evm_distinction_note": (
                "Swirl stIOTA (IOTA L1 Move) is strictly separate from IOTA EVM, which resumed in withdrawal-only mode "
                "Dec 18, 2026 and permanently sunsets block production on Jan 31, 2027."
            ),
        }

        idunn_staking_obj = {
            "name": "Idunn Staking",
            "website": "https://idunnstaking.com/",
            "x_url": "https://x.com/Idunnstaking",
            "operator_note": (
                "German operator Rico Hertwig (§ 5 DDG notice in live v1.2.3 web bundle; contact@idunnstaking.com; "
                "note: no X handle embedded inside the v1.2.3 web bundle)."
            ),
            "architecture_note": (
                "Immutable core Move packages (withdraw/exit_slot can never be paused) with wrapped TreasuryCap inside "
                "shared Pool objects and 2-of-3 multisig-upgradable validator selection rules."
            ),
            "reward_fee_pct": 1.0,
            "instant_exit_fee_pct": 0.1,
            "combined_tvl_iota": round(comb_idunn_iota, 2),
            "combined_tvl_usd": round(comb_idunn_iota * iota_px, 2) if iota_px > 0 else None,
            "pct_of_swirl_tvl": round((comb_idunn_iota / sw_rem_iota) * 100.0, 2) if sw_rem_iota > 0 else None,
            "idunn_events_summary": dict(idunn_ev_summary),
            "baldur_events_summary": dict(baldur_ev_summary),
            "pools": [p for p in (idunn_p, baldur_p) if p],
        }

        # Exact Constant-Product AMM (0.30% fee) vs Direct Provider Slippage Matrix
        pool_by_pair = {
            str(p.get("pair") or ""): p
            for p in ((defi_deep_dive.get("pools_finance") or {}).get("pools") or [])
        }
        sizes_spec: list[tuple[str, float]] = [
            ("10K IOTA", 10_000.0),
            ("100K IOTA", 100_000.0),
            ("$1K", (1_000.0 / iota_px) if iota_px > 0 else 42_589.0),
            ("$10K", (10_000.0 / iota_px) if iota_px > 0 else 425_894.0),
        ]

        def _cp_swap(dx: float, r_in: float, r_out: float, fee: float = 0.003) -> tuple[float, float]:
            if dx <= 0 or r_in <= 0 or r_out <= 0:
                return 0.0, 0.0
            dx_eff = dx * (1.0 - fee)
            out = (dx_eff * r_out) / (r_in + dx_eff)
            impact_ex_fee = (dx_eff / (r_in + dx_eff)) * 100.0
            return out, impact_ex_fee

        pool_vs_provider: list[dict[str, Any]] = []
        for pair_key, lst_sym, direct_rate, direct_fee_note, direct_exit_fee in (
            ("IOTA/stIOTA", "stIOTA", sw_rate_now, "Direct mint 0%; dynamic instant-unstake fee (small)", 0.0),
            ("IOTA/vIOTA", "vIOTA", tl_rate_now, "Direct mint 0%; direct instant-unstake beats AMM at all listed sizes", 0.0),
        ):
            po = pool_by_pair.get(pair_key)
            if not po:
                continue
            r_iota = float(po["reserve_a"]) if po.get("coin_a_symbol") == "IOTA" else float(po["reserve_b"])
            r_lst = float(po["reserve_b"]) if po.get("coin_a_symbol") == "IOTA" else float(po["reserve_a"])
            for sz_lbl, iota_amt in sizes_spec:
                # Buy LST with IOTA
                amm_buy, imp_buy = _cp_swap(iota_amt, r_iota, r_lst)
                dir_buy = iota_amt / direct_rate if direct_rate > 0 else 0.0
                delta_buy = ((amm_buy / dir_buy) - 1.0) * 100.0 if dir_buy > 0 else 0.0
                pool_vs_provider.append(
                    {
                        "pair": pair_key,
                        "asset": lst_sym,
                        "direction": f"buy_{lst_sym}",
                        "size_label": sz_lbl,
                        "input_iota_equiv": round(iota_amt, 2),
                        "amm_out": round(amm_buy, 2),
                        "direct_out": round(dir_buy, 2),
                        "amm_vs_direct_delta_pct": round(delta_buy, 2),
                        "price_impact_ex_fee_pct": round(imp_buy, 2),
                        "amm_fee_pct": 0.3,
                        "direct_fee_note": direct_fee_note,
                        "verdict": "Direct Mint Better" if delta_buy < -0.05 else "Near Parity",
                    }
                )
                # Sell LST (worth iota_amt) for IOTA
                lst_in = iota_amt / direct_rate if direct_rate > 0 else 0.0
                amm_sell, imp_sell = _cp_swap(lst_in, r_lst, r_iota)
                dir_sell = iota_amt * (1.0 - direct_exit_fee)
                delta_sell = ((amm_sell / dir_sell) - 1.0) * 100.0 if dir_sell > 0 else 0.0
                pool_vs_provider.append(
                    {
                        "pair": pair_key,
                        "asset": lst_sym,
                        "direction": f"sell_{lst_sym}",
                        "size_label": sz_lbl,
                        "input_iota_equiv": round(iota_amt, 2),
                        "amm_out": round(amm_sell, 2),
                        "direct_out": round(dir_sell, 2),
                        "amm_vs_direct_delta_pct": round(delta_sell, 2),
                        "price_impact_ex_fee_pct": round(imp_sell, 2),
                        "amm_fee_pct": 0.3,
                        "direct_fee_note": direct_fee_note,
                        "verdict": "Direct Unstake Better" if delta_sell < -0.05 else "Near Parity",
                    }
                )
        # IOTA/USDT0 AMM slippage vs CEX spot
        po_usdt0 = pool_by_pair.get("IOTA/USDT0")
        if po_usdt0 and iota_px > 0:
            r_iota = float(po_usdt0["reserve_a"]) if po_usdt0.get("coin_a_symbol") == "IOTA" else float(po_usdt0["reserve_b"])
            r_usd = float(po_usdt0["reserve_b"]) if po_usdt0.get("coin_a_symbol") == "IOTA" else float(po_usdt0["reserve_a"])
            for sz_lbl, iota_amt in sizes_spec:
                usd_in = iota_amt * iota_px
                amm_buy_iota, imp_b = _cp_swap(usd_in, r_usd, r_iota)
                delta_b = ((amm_buy_iota / iota_amt) - 1.0) * 100.0 if iota_amt > 0 else 0.0
                pool_vs_provider.append(
                    {
                        "pair": "IOTA/USDT0",
                        "asset": "IOTA",
                        "direction": "buy_IOTA",
                        "size_label": sz_lbl,
                        "input_iota_equiv": round(iota_amt, 2),
                        "amm_out": round(amm_buy_iota, 2),
                        "direct_out": round(iota_amt, 2),
                        "amm_vs_direct_delta_pct": round(delta_b, 2),
                        "price_impact_ex_fee_pct": round(imp_b, 2),
                        "amm_fee_pct": 0.3,
                        "direct_fee_note": "No direct mint; compare vs CEX spot",
                        "verdict": "CEX Much Cheaper" if delta_b < -2.0 else "Usable On-Chain",
                    }
                )
        # Idunn / Baldur direct-only reference row
        pool_vs_provider.append(
            {
                "pair": "IDUNN / BALDUR (Direct Only)",
                "asset": "IDUNN/BALDUR",
                "direction": "direct_mint_and_exit",
                "size_label": "All Sizes (10K..$10K+)",
                "input_iota_equiv": None,
                "amm_out": None,
                "direct_out": None,
                "amm_vs_direct_delta_pct": 0.0,
                "price_impact_ex_fee_pct": 0.0,
                "amm_fee_pct": None,
                "direct_fee_note": "No DEX pools yet; immutable 0.0% mint + flat 0.10% instant exit (0% slippage!)",
                "verdict": "0% Slippage Direct Exit (0.10% Flat Fee)",
            }
        )

        lst_staking_analytics = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "daily_exchange_rates": {
                "swirl": swirl_daily_rates,
                "tokenlabs": tl_daily_rates,
                "idunn": idunn_daily_pts,
                "baldur": baldur_daily_pts,
            },
            "pool_vs_provider": pool_vs_provider,
            "swirl_sunset": swirl_sunset,
            "idunn_staking": idunn_staking_obj,
        }
        defi_deep_dive["lst_staking_analytics"] = lst_staking_analytics
        if isinstance(defi_deep_dive.get("lst_comparison"), dict):
            defi_deep_dive["lst_comparison"]["swirl_status"] = {
                "paused_onchain": swirl_sunset["paused_onchain"],
                "checked_at_utc": swirl_sunset["checked_at_utc"],
                "net_flow_nov_dec_2026_iota": swirl_sunset["nov_dec_net_outflow_iota"],
                "operator_cap_transfers": swirl_op_transfers,
                "third_party_sunset_note": swirl_sunset["press_vs_onchain_note"],
            }
            defi_deep_dive["lst_comparison"]["challengers_idunn_staking"] = idunn_staking_obj["pools"]

    # =========================================================================
    # 7. Network Adoption — 90D & 180D Gas Fee Percentiles
    # =========================================================================
    if network_adoption is not None and sh_ok:
        def _pct_block(row: dict[str, Any], prefix: str) -> dict[str, Any]:
            c_iota = {
                "p50": round(float(row.get(f"{prefix}_comp_p50") or 0.0), 6),
                "p75": round(float(row.get(f"{prefix}_comp_p75") or 0.0), 6),
                "p95": round(float(row.get(f"{prefix}_comp_p95") or 0.0), 6),
                "p99": round(float(row.get(f"{prefix}_comp_p99") or 0.0), 6),
            }
            n_iota = {
                "p50": round(float(row.get(f"{prefix}_net_p50") or 0.0), 6),
                "p75": round(float(row.get(f"{prefix}_net_p75") or 0.0), 6),
                "p95": round(float(row.get(f"{prefix}_net_p95") or 0.0), 6),
                "p99": round(float(row.get(f"{prefix}_net_p99") or 0.0), 6),
            }
            return {
                "comp_gas_iota": c_iota,
                "comp_gas_usd": {k: round(v * iota_px, 6) if iota_px > 0 else None for k, v in c_iota.items()},
                "net_gas_iota": n_iota,
                "net_gas_usd": {k: round(v * iota_px, 6) if iota_px > 0 else None for k, v in n_iota.items()},
            }

        gp_windows: dict[str, Any] = {}
        for wr in wave4_raw.get("gas_pct_win_rows") or []:
            wname = str(wr.get("window_name") or "")
            if wname in ("30d", "90d", "180d"):
                gp_windows[wname] = {
                    "ptb_tx": int(wr.get("ptb_tx") or 0),
                    "organic_tx": int(wr.get("organic_tx") or 0),
                    "all_ptb": _pct_block(wr, "all"),
                    "non_hft_organic": _pct_block(wr, "org"),
                }

        gp_weekly: list[dict[str, Any]] = []
        for wr in wave4_raw.get("gas_pct_weekly_rows") or []:
            ws = str(wr.get("week_start_utc") or "")
            if not ws or ws >= partial_today_utc_str:
                continue
            gp_weekly.append(
                {
                    "week_utc": ws,
                    "ptb_tx": int(wr.get("ptb_tx") or 0),
                    "organic_tx": int(wr.get("organic_tx") or 0),
                    "all_comp_p50": round(float(wr.get("all_comp_p50") or 0.0), 6),
                    "all_comp_p75": round(float(wr.get("all_comp_p75") or 0.0), 6),
                    "all_comp_p95": round(float(wr.get("all_comp_p95") or 0.0), 6),
                    "all_comp_p99": round(float(wr.get("all_comp_p99") or 0.0), 6),
                    "org_comp_p50": round(float(wr.get("org_comp_p50") or 0.0), 6),
                    "org_comp_p75": round(float(wr.get("org_comp_p75") or 0.0), 6),
                    "org_comp_p95": round(float(wr.get("org_comp_p95") or 0.0), 6),
                    "org_comp_p99": round(float(wr.get("org_comp_p99") or 0.0), 6),
                    "all_net_p50": round(float(wr.get("all_net_p50") or 0.0), 6),
                    "all_net_p95": round(float(wr.get("all_net_p95") or 0.0), 6),
                    "all_net_p99": round(float(wr.get("all_net_p99") or 0.0), 6),
                    "org_net_p50": round(float(wr.get("org_net_p50") or 0.0), 6),
                    "org_net_p95": round(float(wr.get("org_net_p95") or 0.0), 6),
                    "org_net_p99": round(float(wr.get("org_net_p99") or 0.0), 6),
                }
            )

        network_adoption["gas_percentiles"] = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "iota_spot_usd": round(iota_px, 6) if iota_px > 0 else None,
            "windows": gp_windows,
            "weekly_series": gp_weekly,
            "storage_tail_note": (
                "Organic computation gas stayed flat at 0.001 IOTA ($0.000023) P50/P75/P95 across 180D despite 125x weekly "
                "throughput growth. Higher organic net_gas P50/P95 (~0.0073–0.0119 IOTA) reflects refundable on-chain storage "
                "deposits for permanent TuringCerts v2 notarization/DID objects, not network congestion."
            ),
        }

    # =========================================================================
    # 8. Gas Sponsorship — Top 15 Gas-Station Sponsors + Multi-Window by_project
    # =========================================================================
    if gas_sponsorship is not None and sh_ok:
        # Build dynamic sponsor address -> (label, entity_id, category) lookup
        sponsor_lookup: dict[str, tuple[str, str, str]] = dict(KNOWN_GAS_SPONSOR_MAP)
        for ent in entities_doc.get("entities", []):
            eid = str(ent.get("id") or "")
            ename = str(ent.get("name") or eid)
            egroup = str(ent.get("entity_group") or "real_world_project")
            for sp_a in ent.get("shared_rail_sponsors") or []:
                na_sp = normalize_addr(sp_a)
                if na_sp and na_sp not in sponsor_lookup:
                    sponsor_lookup[na_sp] = (f"{ename} Gas Sponsor", eid, egroup)
        reg_pkgs_meta = wave4_raw.get("all_registered_pkgs_meta") or {}

        sp_rows = wave4_raw.get("top_sponsors_rows") or []
        all_gasless_denom = int((gas_sponsorship.get("summary_all_time") or {}).get("gasless_ptb_tx") or 0)
        top_sponsors_out: list[dict[str, Any]] = []
        by_ent_sponsor_agg: dict[str, dict[str, Any]] = {}
        rw_30d_net_sub_iota = 0.0

        for idx, sr in enumerate(sp_rows, start=1):
            g_owner = normalize_addr(sr.get("gas_owner"))
            tx_all = int(sr.get("tx_all") or 0)
            tx_90 = int(sr.get("tx_90d") or 0)
            tx_30 = int(sr.get("tx_30d") or 0)
            u_all = int(sr.get("unique_users_all") or 0)
            u_90 = int(sr.get("unique_users_90d") or 0)
            u_30 = int(sr.get("unique_users_30d") or 0)
            c_all = float(sr.get("comp_gas_iota_all") or 0.0)
            c_90 = float(sr.get("comp_gas_iota_90d") or 0.0)
            c_30 = float(sr.get("comp_gas_iota_30d") or 0.0)
            n_all = float(sr.get("net_gas_iota_all") or 0.0)
            n_90 = float(sr.get("net_gas_iota_90d") or 0.0)
            n_30 = float(sr.get("net_gas_iota_30d") or 0.0)
            top_pkgs = [normalize_addr(p) for p in (sr.get("top_pkgs") or []) if p]

            lbl, eid, cat = sponsor_lookup.get(g_owner, (None, None, None))
            if lbl is None:
                for tp in top_pkgs:
                    pm = reg_pkgs_meta.get(tp)
                    if pm:
                        eid = pm["entity_id"]
                        lbl = f"{pm['entity_name']} Sponsor"
                        cat = pm["entity_group"]
                        break
            if lbl is None:
                lbl = f"Unlabeled Sponsor ({top_pkgs[0][:10]}...)" if top_pkgs else f"Unlabeled Sponsor ({g_owner[:10]}...)"
                cat = "unlabeled"

            if cat in ("real_world", "real_world_project") and tx_30 > 0:
                rw_30d_net_sub_iota += max(0.0, n_30)

            if eid:
                eagg = by_ent_sponsor_agg.setdefault(
                    eid,
                    {
                        "tx_all": 0,
                        "tx_90d": 0,
                        "tx_30d": 0,
                        "users_all": 0,
                        "users_90d": 0,
                        "users_30d": 0,
                        "comp_all": 0.0,
                        "comp_90d": 0.0,
                        "comp_30d": 0.0,
                        "net_all": 0.0,
                        "net_90d": 0.0,
                        "net_30d": 0.0,
                    },
                )
                eagg["tx_all"] += tx_all
                eagg["tx_90d"] += tx_90
                eagg["tx_30d"] += tx_30
                eagg["users_all"] += u_all
                eagg["users_90d"] += u_90
                eagg["users_30d"] += u_30
                eagg["comp_all"] += c_all
                eagg["comp_90d"] += c_90
                eagg["comp_30d"] += c_30
                eagg["net_all"] += n_all
                eagg["net_90d"] += n_90
                eagg["net_30d"] += n_30

            if idx <= 20:
                top_sponsors_out.append(
                    {
                        "rank": idx,
                        "gas_owner": g_owner,
                        "attributed_project": lbl,
                        "entity_id": eid,
                        "category": cat,
                        "is_active_30d": tx_30 > 0,
                        "sponsored_tx_all": tx_all,
                        "sponsored_tx_90d": tx_90,
                        "sponsored_tx_30d": tx_30,
                        "unique_users_all": u_all,
                        "unique_users_90d": u_90,
                        "unique_users_30d": u_30,
                        "comp_gas_iota": round(c_all, 4),
                        "comp_gas_iota_90d": round(c_90, 4),
                        "comp_gas_iota_30d": round(c_30, 4),
                        "net_gas_iota": round(n_all, 4),
                        "net_gas_iota_90d": round(n_90, 4),
                        "net_gas_iota_30d": round(n_30, 4),
                        "net_gas_usd_all": round(n_all * iota_px, 2) if iota_px > 0 else None,
                        "net_gas_usd_30d": round(n_30 * iota_px, 2) if iota_px > 0 else None,
                        "first_ts_utc": format_iso_utc(sr.get("first_ts")),
                        "last_ts_utc": format_iso_utc(sr.get("last_ts")),
                        "iotascan_url": f"https://iotascan.com/mainnet/account/{g_owner}",
                    }
                )

        top15_sum = sum(x["sponsored_tx_all"] for x in top_sponsors_out[:15])
        top15_cov_pct = round((top15_sum / all_gasless_denom) * 100.0, 3) if all_gasless_denom > 0 else 0.0

        # Build multi-window by_project_windows (30d / 90d / all)
        ea_blk = (sentio_data or {}).get("entity_attribution") or {}
        all_ea_rows: list[tuple[str, dict[str, Any]]] = []
        for gkey, gname in (
            ("real_world_projects", "real_world_project"),
            ("hft_fee_paying", "hft_fee_paying"),
            ("defi_bridge_infra", "defi_bridge_infra"),
            ("iota_frameworks", "iota_framework"),
        ):
            for erow in ea_blk.get(gkey) or []:
                all_ea_rows.append((gname, erow))

        by_proj_30 = []
        for prow in gas_sponsorship.get("by_project") or []:
            eid = str(prow["id"])
            sagg = by_ent_sponsor_agg.get(eid) or {}
            n30 = round(float(sagg.get("net_30d") or 0.0), 4)
            by_proj_30.append(
                {
                    **prow,
                    "net_gas_subsidy_iota": n30 if prow.get("sponsored_tx_30d", 0) > 0 else 0.0,
                    "net_gas_subsidy_usd": round(n30 * iota_px, 4)
                    if (prow.get("sponsored_tx_30d", 0) > 0 and iota_px > 0)
                    else 0.0,
                }
            )

        def _build_proj_window(win_k: str) -> list[dict[str, Any]]:
            tx_key = f"tx_{win_k}"
            sp_key = f"tx_{win_k}"
            u_key = f"users_{win_k}"
            c_key = f"comp_{win_k}"
            n_key = f"net_{win_k}"
            rows_out: list[dict[str, Any]] = []
            for gname, erow in all_ea_rows:
                eid = str(erow["id"])
                tot_tx = int(erow.get(tx_key) or 0)
                if tot_tx <= 0:
                    continue
                sagg = by_ent_sponsor_agg.get(eid) or {}
                sp_tx = min(tot_tx, int(sagg.get(sp_key) or 0))
                if win_k == "30d" and erow.get("sponsored_tx_30d") is not None:
                    sp_tx = int(erow.get("sponsored_tx_30d") or 0)
                sp_pct = round(min(100.0, (sp_tx / tot_tx) * 100.0), 2) if tot_tx > 0 else 0.0
                n_iota = round(float(sagg.get(n_key) or 0.0), 4)
                c_iota = round(float(sagg.get(c_key) or 0.0), 4)
                rows_out.append(
                    {
                        "id": eid,
                        "name": str(erow["name"]),
                        "entity_group": gname,
                        "tx_total": tot_tx,
                        "sponsored_tx": sp_tx,
                        "sponsored_pct": sp_pct,
                        "unique_sponsored_users": int(sagg.get(u_key) or 0),
                        "comp_gas_subsidy_iota": c_iota,
                        "net_gas_subsidy_iota": n_iota,
                        "net_gas_subsidy_usd": round(n_iota * iota_px, 2) if iota_px > 0 else None,
                    }
                )
            g_ord = {"real_world_project": 0, "hft_fee_paying": 1, "iota_framework": 2, "defi_bridge_infra": 3}
            rows_out.sort(key=lambda x: (g_ord.get(x["entity_group"], 9), -x["sponsored_pct"], -x["tx_total"]))
            return rows_out

        gas_sponsorship["top_sponsors"] = top_sponsors_out
        gas_sponsorship["top15_coverage_pct"] = top15_cov_pct
        gas_sponsorship["real_world_30d_subsidy_iota"] = round(rw_30d_net_sub_iota, 2)
        gas_sponsorship["real_world_30d_subsidy_usd"] = round(rw_30d_net_sub_iota * iota_px, 2) if iota_px > 0 else None
        gas_sponsorship["by_project_windows"] = {
            "30d": by_proj_30,
            "90d": _build_proj_window("90d"),
            "all": _build_proj_window("all"),
        }

    # =========================================================================
    # 9. Complete .iota (IOTA Names) Audit -> top-level ecosystem_iota_names
    # =========================================================================
    ecosystem_iota_names: dict[str, Any] | None = None
    if iota_names_rpc or sh_ok:
        rpc_in = iota_names_rpc or {}
        # Payments (direct registrations + renewals)
        dir_reg_cnt = 0
        dir_reg_yrs = 0
        dir_reg_iota = 0.0
        ren_cnt = 0
        ren_yrs = 0
        ren_iota = 0.0
        pay_by_month: dict[str, dict[str, Any]] = {}
        if sh_ok:
            for pr in wave4_raw.get("names_pay_rows") or []:
                m_utc = str(pr.get("month_utc") or "")
                is_ren = bool(pr.get("is_renewal"))
                ev_n = int(pr.get("events") or 0)
                yrs = int(pr.get("total_years") or 0)
                paid = float(pr.get("paid_iota") or 0.0)
                mb = pay_by_month.setdefault(
                    m_utc,
                    {"month_utc": m_utc, "direct_reg_events": 0, "direct_reg_iota": 0.0, "renewal_events": 0, "renewal_iota": 0.0, "auction_events": 0, "auction_iota": 0.0},
                )
                if is_ren:
                    ren_cnt += ev_n
                    ren_yrs += yrs
                    ren_iota += paid
                    mb["renewal_events"] += ev_n
                    mb["renewal_iota"] = round(mb["renewal_iota"] + paid, 2)
                else:
                    dir_reg_cnt += ev_n
                    dir_reg_yrs += yrs
                    dir_reg_iota += paid
                    mb["direct_reg_events"] += ev_n
                    mb["direct_reg_iota"] = round(mb["direct_reg_iota"] + paid, 2)

        # Genesis Auctions
        auc_cnt = 0
        auc_iota = 0.0
        if sh_ok:
            for ar in wave4_raw.get("names_auc_rows") or []:
                m_utc = str(ar.get("month_utc") or "")
                cnt_a = int(ar.get("auctions_finalized") or 0)
                tot_a = float(ar.get("total_winning_iota") or 0.0)
                auc_cnt += cnt_a
                auc_iota += tot_a
                mb = pay_by_month.setdefault(
                    m_utc,
                    {"month_utc": m_utc, "direct_reg_events": 0, "direct_reg_iota": 0.0, "renewal_events": 0, "renewal_iota": 0.0, "auction_events": 0, "auction_iota": 0.0},
                )
                mb["auction_events"] += cnt_a
                mb["auction_iota"] = round(mb["auction_iota"] + tot_a, 2)

        top_auction_wins: list[dict[str, Any]] = []
        if sh_ok:
            for rank_i, tar in enumerate(wave4_raw.get("names_top_auc_rows") or [], start=1):
                dom_name = _parse_move_name(tar.get("name_raw"))
                bid_i = round(float(tar.get("winning_bid_iota") or 0.0), 2)
                dig = str(tar.get("digest") or "")
                top_auction_wins.append(
                    {
                        "rank": rank_i,
                        "name": dom_name,
                        "winning_bid_iota": bid_i,
                        "winning_bid_usd": round(bid_i * iota_px, 2) if iota_px > 0 else None,
                        "winner": normalize_addr(tar.get("winner")),
                        "digest": dig,
                        "ts_utc": format_iso_utc(tar.get("ts_utc")),
                        "iotascan_url": f"https://iotascan.com/mainnet/tx/{dig}",
                    }
                )

        # Secondary market check (Kiosk + TradePort bids)
        kiosk_name_sales = 0
        if sh_ok:
            for kr in wave4_raw.get("names_kiosk_rows") or []:
                ktype = str(kr.get("type") or "")
                if "ItemPurchased" in ktype and ("NameRegistration" in ktype or IOTA_NAMES_PACKAGE_ID in ktype):
                    kiosk_name_sales += int(kr.get("cnt") or 0)
        tp_created = 0
        tp_cancelled = 0
        tp_matched = 0
        tp_unfilled_bids: list[dict[str, Any]] = []
        if sh_ok:
            for tr in wave4_raw.get("names_tradeport_rows") or []:
                ttype = str(tr.get("type") or "")
                raw_f = tr.get("fields")
                try:
                    pf = json.loads(raw_f) if isinstance(raw_f, str) else (raw_f or {})
                except Exception:  # noqa: BLE001
                    pf = {}
                if "CreateSingleBidEvent" in ttype:
                    tp_created += 1
                    pr_raw = pf.get("price") or pf.get("bid_amount") or pf.get("amount") or 0
                    tp_unfilled_bids.append(
                        {
                            "ts_utc": format_iso_utc(tr.get("ts_utc")),
                            "digest": str(tr.get("digest") or ""),
                            "bid_iota": round(to_iota(pr_raw), 2),
                            "status": "cancelled",
                        }
                    )
                elif "CancelSingleBidEvent" in ttype:
                    tp_cancelled += 1
                elif "MatchSingleBidEvent" in ttype:
                    tp_matched += 1
        tp_unfilled_bids.sort(key=lambda x: x["bid_iota"], reverse=True)

        tot_prim_rev_iota = round(auc_iota + dir_reg_iota + ren_iota, 2)
        tot_prim_rev_usd = round(tot_prim_rev_iota * iota_px, 2) if iota_px > 0 else None

        # Merge existing monthly core events with payment/auction monthly series
        w3_inames = ((defi_deep_dive or {}).get("emerging_ecosystem") or {}).get("iota_names") or {}
        w3_monthly_by_m = {str(r["month_utc"]): r for r in (w3_inames.get("monthly_series") or [])}
        all_months = sorted(set(pay_by_month.keys()) | set(w3_monthly_by_m.keys()))
        merged_monthly: list[dict[str, Any]] = []
        for m_utc in all_months:
            pm = pay_by_month.get(m_utc) or {}
            wm = w3_monthly_by_m.get(m_utc) or {}
            merged_monthly.append(
                {
                    "month_utc": m_utc,
                    "added": int(wm.get("added") or 0) + int(pm.get("auction_events") or 0),
                    "core_added": int(wm.get("added") or 0),
                    "auction_events": int(pm.get("auction_events") or 0),
                    "auction_iota": round(float(pm.get("auction_iota") or 0.0), 2),
                    "direct_reg_events": int(pm.get("direct_reg_events") or 0),
                    "direct_reg_iota": round(float(pm.get("direct_reg_iota") or 0.0), 2),
                    "renewal_events": int(pm.get("renewal_events") or 0),
                    "renewal_iota": round(float(pm.get("renewal_iota") or 0.0), 2),
                    "removed": int(wm.get("removed") or 0),
                    "target_set": int(wm.get("target_set") or 0),
                    "reverse_set": int(wm.get("reverse_set") or 0),
                }
            )

        ecosystem_iota_names = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "rpc_snapshot_utc": rpc_in.get("rpc_snapshot_utc"),
            "unit": "IOTA",
            "package_id": IOTA_NAMES_PACKAGE_ID,
            "registry_object_id": IOTA_NAMES_REGISTRY_ID,
            "table_object_id": IOTA_NAMES_TABLE_ID,
            "active_total": int(rpc_in.get("active_total") or w3_inames.get("active_names") or 0),
            "active_names": int(rpc_in.get("active_total") or w3_inames.get("active_names") or 0),
            "top_level_count": int(rpc_in.get("top_level_count") or 0),
            "subnames_count": int(rpc_in.get("subnames_count") or 0),
            "with_target_address": int(rpc_in.get("with_target_address") or 0),
            "reverse_lookups": int(rpc_in.get("reverse_lookups") or 0),
            "with_user_data": int(rpc_in.get("with_user_data") or 0),
            "expired_top_level": int(rpc_in.get("expired_top_level") or 0),
            "expired_subnames": int(rpc_in.get("expired_subnames") or 0),
            "leaf_sentinel_subnames": int(rpc_in.get("leaf_sentinel_subnames") or 0),
            "primary_revenue_iota": tot_prim_rev_iota,
            "primary_revenue_usd": tot_prim_rev_usd,
            "revenue_breakdown": {
                "genesis_auctions_count": auc_cnt,
                "genesis_auctions_iota": round(auc_iota, 2),
                "direct_registrations_count": dir_reg_cnt,
                "direct_registrations_years": dir_reg_yrs,
                "direct_registrations_iota": round(dir_reg_iota, 2),
                "renewals_count": ren_cnt,
                "renewals_years": ren_yrs,
                "renewals_iota": round(ren_iota, 2),
            },
            "treasury_balance_iota": rpc_in.get("treasury_balance_iota"),
            "treasury_note": (
                "Live BalanceKey<IOTA> treasury holds 59,650.00 IOTA (109,400 direct/renewal IOTA minus 49,750 IOTA "
                "withdrawn and staked in Epoch 424 on Jul 3, 2026); Genesis Auction revenue (373,492.85 IOTA) was "
                "collected separately inside auction package 0x7f58de1c..."
            ),
            "pricing_iota_per_year": {"3": 1500, "4": 250, "5_to_63": 50},
            "q1_2027_cliff_count": int(rpc_in.get("q1_2027_cliff_count") or 0),
            "q1_2027_cliff_top_level": int(rpc_in.get("q1_2027_cliff_top_level") or 0),
            "q1_2027_cliff_share_pct": rpc_in.get("q1_2027_cliff_share_pct"),
            "expiration_histogram": rpc_in.get("expiration_histogram") or [],
            "expiration_monthly_zoom": rpc_in.get("expiration_monthly_zoom") or [],
            "length_distribution": rpc_in.get("length_distribution") or [],
            "top_subname_parents": rpc_in.get("top_subname_parents") or [],
            "monthly_series": merged_monthly,
            "top_auction_wins": top_auction_wins,
            "secondary_sales": [],
            "sales_summary": {
                "kiosk_sales_count": kiosk_name_sales,
                "tradeport_bids_created": tp_created,
                "tradeport_bids_cancelled": tp_cancelled,
                "tradeport_bids_matched": tp_matched,
                "secondary_volume_iota": 0.0,
                "secondary_volume_usd": 0.0,
                "top_unfilled_bids": tp_unfilled_bids[:6],
                "honesty_note": (
                    f"Marketplace Secondary Sales (Kiosk & TradePort): {kiosk_name_sales + tp_matched} filled "
                    f"({tp_created} TradePort bids placed, {tp_cancelled} cancelled, {tp_matched} matched; 0.00 IOTA volume). "
                    "Excludes private P2P wallet transfers or off-chain OTC agreements."
                ),
            },
            # Preserve legacy Wave-3 counters for backward compatibility
            "total_registered": int(w3_inames.get("total_registered") or 0),
            "total_removed": int(w3_inames.get("total_removed") or 0),
            "user_register_txs": int(w3_inames.get("user_register_txs") or dir_reg_cnt),
            "admin_register_txs": int(w3_inames.get("admin_register_txs") or 0),
            "renewal_txs": int(w3_inames.get("renewal_txs") or 0),
            "renewal_calls": int(w3_inames.get("renewal_calls") or ren_cnt),
            "target_address_set_events": int(w3_inames.get("target_address_set_events") or 0),
            "reverse_lookup_set_events": int(w3_inames.get("reverse_lookup_set_events") or 0),
            "reverse_lookup_unset_events": int(w3_inames.get("reverse_lookup_unset_events") or 0),
            "user_data_set_events": int(w3_inames.get("user_data_set_events") or 0),
        }
        if defi_deep_dive and isinstance(defi_deep_dive.get("emerging_ecosystem"), dict):
            defi_deep_dive["emerging_ecosystem"]["iota_names"] = ecosystem_iota_names

    # =========================================================================
    # 10. CEX Cold-Rotation Detector (>= 5M IOTA, 180D) + Staked-Adjusted Summary
    # =========================================================================
    cold_rotations_obj: dict[str, Any] | None = None
    if sh_ok:
        cex_w_to_eid = wave4_raw.get("cex_wallet_to_entity") or {}
        # Build wallet label lookup from cex_doc
        cex_w_label: dict[str, str] = {}
        for ex in cex_doc.get("exchanges", []):
            for w in ex.get("wallets") or []:
                na_w = normalize_addr(w.get("address"))
                if na_w:
                    cex_w_label[na_w] = str(w.get("label") or ex.get("name") or ex.get("id"))
        for cl in cex_doc.get("unattributed_exchange_clusters", []):
            for w in cl.get("wallets") or []:
                na_w = normalize_addr(w.get("address"))
                if na_w:
                    cex_w_label[na_w] = str(w.get("label") or cl.get("name") or cl.get("id"))

        # Group counterparties by digest
        cp_by_dig: dict[str, list[dict[str, Any]]] = defaultdict(list)
        for cr in wave4_raw.get("cex_rot_cp_rows") or []:
            cp_by_dig[str(cr.get("digest") or "")].append(cr)

        ext_prof_by_addr: dict[str, dict[str, Any]] = {
            normalize_addr(r.get("owner_address")): r
            for r in (wave4_raw.get("cex_rot_ext_rows") or [])
            if r.get("owner_address")
        }

        # Verified forensic classification rules for known external >= 5M recipients
        known_ext_classes: dict[str, tuple[str, str, str]] = {
            "0x5dd9e63c3b5314762c4a55f014ed4606d8afcf052635889dbc67052873f540a0": (
                "cluster_router",
                "Cluster U3 Cold Staging Candidate",
                "Batched U1 + U3 Hot transfers and swept 183.52M IOTA directly into Cluster U3 Cold (0x3fd7ec7f...) on 2026-10-12.",
            ),
            "0xce788cc2ba98a2d7a028eaf2e62f4c39a914669cce5798a777870b7e83123184": (
                "cluster_router",
                "Cluster U4 Rapid Forwarding Router Candidate",
                "720 TXs / 258.17M IOTA turnover with ~0.06 IOTA residual: forwards deposits in 3-30s straight into Cluster U4 Hot (0x2ab07ce8...).",
            ),
            "0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2": (
                "foundation_ops",
                "IOTA Foundation Operations Treasury",
                "Verified IOTA Foundation Operations treasury wallet (registry/genesis_whales.yaml).",
            ),
            "0xdad128da865ab192a517446372458525453181c7dca69d56f5e163c07c0cb642": (
                "staking_whale",
                "Binance Validator Top Delegator",
                "Known validator delegator whale (registry/genesis_whales.yaml) holding 62.21M+ IOTA staked on Binance validator pool.",
            ),
            "0xb9010ce4f84bf7510cd2af07061643d54d384a9e839f92abf661365381b77900": (
                "staking_whale",
                "Kiln Top Delegator",
                "Known institutional validator delegator (registry/genesis_whales.yaml; 4.91B lifetime turnover; migrated Dec 18-22 Kiln->Luganodes).",
            ),
            "0x7190561010ebe4dcd4b698d41927d93482c6bdb481af7f7ed4aad768d5500ec2": (
                "staking_whale",
                "Genesis Staking Whale (0x71905610...)",
                "Genesis timelocked_staking address; staked 8.07M IOTA via request_add_stake within 18 minutes of withdrawal (9.98M IOTA staked across 3 validators).",
            ),
        }

        tot_legs = 0
        tot_gross = 0.0
        int_legs = 0
        int_gross = 0.0
        ext_legs = 0
        ext_gross = 0.0
        class_counts: Counter[str] = Counter()
        class_iota: defaultdict[str, float] = defaultdict(float)
        internal_by_ex: defaultdict[str, dict[str, Any]] = defaultdict(lambda: {"legs": 0, "gross_iota": 0.0})
        flagged_events: list[dict[str, Any]] = []
        kucoin_dec15_legs: list[dict[str, Any]] = []

        for lr in wave4_raw.get("cex_rot_legs_rows") or []:
            dig = str(lr.get("digest") or "")
            ts_u = format_iso_utc(lr.get("ts_utc"))
            from_w = normalize_addr(lr.get("from_cex"))
            amt = abs(float(lr.get("delta_iota") or 0.0))
            from_eid = cex_w_to_eid.get(from_w, "unknown")
            from_lbl = cex_w_label.get(from_w, from_eid)
            tot_legs += 1
            tot_gross += amt

            cps = cp_by_dig.get(dig) or []
            pos_cps = [c for c in cps if float(c.get("delta_iota") or 0.0) > 0]
            pos_addrs = [normalize_addr(c.get("owner_address")) for c in pos_cps]
            all_pos_in_cex = bool(pos_addrs) and all(a in cex_w_to_eid for a in pos_addrs)

            if from_eid == "kucoin" and (ts_u or "").startswith("2026-12-15"):
                kucoin_dec15_legs.append(
                    {
                        "ts_utc": ts_u,
                        "digest": dig,
                        "from_wallet": from_w,
                        "from_label": from_lbl,
                        "amount_iota": round(amt, 2),
                        "outputs": [
                            {
                                "to_wallet": normalize_addr(c.get("owner_address")),
                                "to_label": cex_w_label.get(normalize_addr(c.get("owner_address")), "Unknown"),
                                "delta_iota": round(float(c.get("delta_iota") or 0.0), 2),
                            }
                            for c in pos_cps
                        ],
                    }
                )

            if all_pos_in_cex:
                int_legs += 1
                int_gross += amt
                class_counts["internal_cold_rotation"] += 1
                class_iota["internal_cold_rotation"] += amt
                internal_by_ex[from_eid]["legs"] += 1
                internal_by_ex[from_eid]["gross_iota"] += amt
            else:
                # Find the main external recipient (>= 5M IOTA or largest positive non-CEX output)
                ext_outs = [c for c in pos_cps if normalize_addr(c.get("owner_address")) not in cex_w_to_eid]
                ext_outs.sort(key=lambda c: float(c.get("delta_iota") or 0.0), reverse=True)
                if not ext_outs:
                    int_legs += 1
                    int_gross += amt
                    class_counts["internal_cold_rotation"] += 1
                    class_iota["internal_cold_rotation"] += amt
                    continue
                top_ext = ext_outs[0]
                to_w = normalize_addr(top_ext.get("owner_address"))
                to_amt = round(float(top_ext.get("delta_iota") or 0.0), 2)
                ext_legs += 1
                ext_gross += to_amt

                if to_w in known_ext_classes:
                    cls, to_lbl, proof = known_ext_classes[to_w]
                elif known_addr_labels_ref and to_w in known_addr_labels_ref:
                    k_lbl, k_cat = known_addr_labels_ref[to_w]
                    cls = "staking_whale" if k_cat in ("validator", "genesis_whale") else "external_withdrawal"
                    to_lbl = k_lbl
                    proof = f"Matched known {k_cat} address ({k_lbl})."
                else:
                    prof = ext_prof_by_addr.get(to_w) or {}
                    cls = "external_withdrawal"
                    to_lbl = f"External Address ({to_w[:10]}...)"
                    first_seen_str = (format_iso_utc(prof.get("first_seen_utc")) or "")[:10]
                    if first_seen_str:
                        proof = (
                            f"Lifetime TXs={int(prof.get('tx_count') or 0)}, net liquid={float(prof.get('net_liquid_iota') or 0.0):,.0f} IOTA, "
                            f"first seen {first_seen_str}."
                        )
                    else:
                        proof = (
                            f"Lifetime TXs={int(prof.get('tx_count') or 0)}, net liquid={float(prof.get('net_liquid_iota') or 0.0):,.0f} IOTA "
                            "(no prior Sentio history)."
                        )

                class_counts[cls] += 1
                class_iota[cls] += to_amt
                flagged_events.append(
                    {
                        "ts_utc": ts_u,
                        "digest": dig,
                        "from_cex_id": from_eid,
                        "from_wallet": from_w,
                        "from_wallet_label": from_lbl,
                        "to_wallet": to_w,
                        "to_label": to_lbl,
                        "amount_iota": to_amt,
                        "classification": cls,
                        "proof_summary": proof,
                        "iotascan_url": f"https://iotascan.com/mainnet/tx/{dig}",
                    }
                )

        cold_rotations_obj = {
            "window_days": 180,
            "threshold_iota": 5_000_000,
            "wallets_scanned": len(cex_w_to_eid),
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "complete_utc_days_only": True,
            "unit": "IOTA",
            "total_legs": tot_legs,
            "total_gross_iota": round(tot_gross, 2),
            "internal_legs": int_legs,
            "internal_gross_iota": round(int_gross, 2),
            "internal_share_pct": round((int_legs / tot_legs) * 100.0, 2) if tot_legs > 0 else 0.0,
            "external_legs": ext_legs,
            "external_gross_iota": round(ext_gross, 2),
            "by_classification": {
                k: {"legs": int(class_counts.get(k, 0)), "volume_iota": round(float(class_iota.get(k, 0.0)), 2)}
                for k in ("internal_cold_rotation", "cluster_router", "staking_whale", "foundation_ops", "external_withdrawal")
            },
            "internal_by_venue": {
                k: {"legs": v["legs"], "gross_iota": round(v["gross_iota"], 2)}
                for k, v in sorted(internal_by_ex.items(), key=lambda kv: kv[1]["gross_iota"], reverse=True)
            },
            "kucoin_dec15_proof": {
                "summary": (
                    "KuCoin executed a two-hop internal cold rotation on Dec 15, 2026: KuCoin #1 -> KuCoin #2 (20.00M IOTA at 16:43 UTC), "
                    "then KuCoin #2 -> KuCoin #4 Cold (0xe333663e..., +20.00M IOTA) with 253,312.15 IOTA atomic change returned straight "
                    "to KuCoin #3 in the exact same transaction (Enc7wGB3ie7gxomYtKhLLyFJnFA7unBmCTE2JnBu35Mj). Zero IOTA left KuCoin."
                ),
                "legs": kucoin_dec15_legs,
            },
            "analytical_explainer": (
                "A CEX cold rotation is internal custody housekeeping — NOT a bullish supply shock, NOT a bearish sell signal, "
                "and NOT off-exchange whale accumulation. When an exchange sweeps e.g. 20M IOTA from a hot wallet into a new cold "
                "wallet with atomic change returning to another exchange wallet, zero sell-side supply changes. Only genuine external "
                "withdrawals into validator staking (74.4M IOTA over 180D) or independent wallets actually reduce exchange liquidity."
            ),
            "flagged_events": flagged_events,
        }
        if isinstance(sentio_data.get("cex_flows"), dict):
            sentio_data["cex_flows"]["cold_rotations"] = cold_rotations_obj

    # Staked-Adjusted Cohorts Summary (0 SU RPC + existing cohorts reconciliation)
    if sh_ok and isinstance(sentio_data.get("whale_watcher"), dict):
        ww = sentio_data["whale_watcher"]
        hc = ww.get("holder_cohorts") or {}
        sup = (rpc_data or {}).get("supply") or {}
        tot_sup_i = float(sup.get("total_supply_iota") or 0.0)
        tot_stk_i = float(sup.get("total_staked_iota") or 0.0)
        liq_coh_i = float(hc.get("total_liquid_supply_iota") or 0.0)
        comb_acc_i = liq_coh_i + tot_stk_i
        gw_sum = (genesis_whales_section or {}).get("summary") or {}
        ww["staked_adjusted_summary"] = {
            "as_of_complete_utc_day": last_complete_day_utc_str,
            "unit": "IOTA",
            "total_supply_iota": round(tot_sup_i, 2),
            "liquid_cohorts_iota": round(liq_coh_i, 2),
            "liquid_cohorts_pct_supply": round((liq_coh_i / tot_sup_i) * 100.0, 2) if tot_sup_i > 0 else None,
            "liquid_funded_wallets": int(hc.get("total_funded_wallets_now") or 0),
            "total_staked_iota": round(tot_stk_i, 2),
            "staked_pct_supply": round((tot_stk_i / tot_sup_i) * 100.0, 2) if tot_sup_i > 0 else None,
            "combined_accounted_iota": round(comb_acc_i, 2),
            "combined_accounted_pct_supply": round((comb_acc_i / tot_sup_i) * 100.0, 2) if tot_sup_i > 0 else None,
            "residual_shared_timelock_iota": round(max(0.0, tot_sup_i - comb_acc_i), 2),
            "genesis_whales_tracked_staked_iota": round(float(gw_sum.get("total_staked_iota") or 0.0), 2),
            "genesis_whales_tracked_timelocked_iota": round(float(gw_sum.get("total_timelocked_iota") or 0.0), 2),
            "sentio_schema_note": (
                "Sentio exposes only transactions/events/move_calls/balance_changes/object_changes (no per-address staking "
                "snapshot table); this 0-SU RPC overlay reconciles liquid Glassnode cohorts with total delegated stake."
            ),
            "disclosure": (
                f"Liquid Glassnode cohorts ({int(hc.get('total_funded_wallets_now') or 0):,} wallets) capture "
                f"{liq_coh_i / 1e9:.3f}B IOTA ({(liq_coh_i / tot_sup_i * 100.0) if tot_sup_i > 0 else 0:.1f}% of supply) "
                f"plus {tot_stk_i / 1e9:.3f}B IOTA ({(tot_stk_i / tot_sup_i * 100.0) if tot_sup_i > 0 else 0:.1f}%) delegated "
                f"in validator staking pools = {comb_acc_i / 1e9:.3f}B IOTA ({(comb_acc_i / tot_sup_i * 100.0) if tot_sup_i > 0 else 0:.1f}% of total supply)."
            ),
        }

    return ecosystem_iota_names, cold_rotations_obj


# ---------------------------------------------------------------------------
# Snapshot Assembly
# ---------------------------------------------------------------------------


def build_snapshot() -> dict[str, Any]:
    if "SENTIO_API_KEY" not in os.environ:
        load_dotenv_silent(ENV_PATH)

    entities_doc, cex_doc, pkg_index, deployer_index = load_registries()
    shared_rail_rules = build_shared_rail_rules(entities_doc)
    genesis_whales_doc = load_genesis_whales()
    source_status: dict[str, Any] = {}

    # 1. Core IOTA RPC
    rpc_data = timed_call(
        source_status,
        "iota_json_rpc",
        lambda: fetch_rpc_core(entities_doc, cex_doc, genesis_whales_doc),
    )

    # 2. IOTA GraphQL: Full Genesis-to-present epochs + validator history + 250 unfiltered TXs + 250 PTBs
    gql_epochs = None
    unfiltered_summary = None
    ptb_summary = None
    val_history = None
    if rpc_data is not None:
        curr_epoch = rpc_data["current_epoch"]["epoch_id"]

        def _fetch_gql_bundle() -> tuple[dict[str, Any], dict[str, Any], dict[str, Any]]:
            ep = fetch_graphql_epochs_and_retention(curr_epoch)
            raw_250 = fetch_graphql_tx_sample(250, ptb_only=False)
            ptb_250 = fetch_graphql_tx_sample(250, ptb_only=True)
            unf = analyze_tx_sample(
                raw_250,
                pkg_index,
                deployer_index,
                include_entity_breakdown=False,
                shared_rail_rules=shared_rail_rules,
            )
            ptb = analyze_tx_sample(
                ptb_250,
                pkg_index,
                deployer_index,
                include_entity_breakdown=True,
                shared_rail_rules=shared_rail_rules,
            )
            return ep, unf, ptb

        gql_bundle = timed_call(source_status, "iota_graphql", _fetch_gql_bundle)
        if gql_bundle is not None:
            gql_epochs, unfiltered_summary, ptb_summary = gql_bundle

        val_history = timed_call(
            source_status,
            "iota_graphql_validator_history",
            lambda: fetch_graphql_validator_history(
                curr_epoch,
                rpc_data["staking_and_decentralization"]["validators"],
            ),
        )

    # 2B. Direct-RPC DeFi (Swirl, TokenLabs, Idunn/Baldur, Virtue) + Pools Audit + BTC Spot + Wave-4 Free RPC/Klines
    defi_direct_rpc = timed_call(source_status, "iota_defi_direct_rpc", fetch_defi_direct_rpc)
    btc_ref_price_usd = timed_call(
        source_status, "btc_spot_price", fetch_btc_reference_price_usd
    )
    pools_finance_nodes = timed_call(
        source_status, "iota_graphql_pools_audit", fetch_graphql_pools_finance_audit
    )
    iota_price_waterfall = timed_call(
        source_status, "iota_daily_price_waterfall", fetch_iota_daily_price_waterfall
    )
    binance_iota_klines = (
        (iota_price_waterfall or {}).get("daily_closes")
        if isinstance(iota_price_waterfall, dict)
        else {}
    ) or {}
    iota_price_source_label = (
        str((iota_price_waterfall or {}).get("source_label") or "okx_IOTA-USDT_1Dutc_close")
        if isinstance(iota_price_waterfall, dict)
        else "okx_IOTA-USDT_1Dutc_close"
    )
    iota_names_rpc = timed_call(
        source_status, "iota_names_rpc_audit", fetch_iota_names_rpc_audit
    )

    # 2C. Live Salus v2 + v1 Trade Ledger & Public DWR Enrichment (0 Sentio SU, fault-isolated)
    try:
        from salus_trades import fetch_salus_trades
    except ImportError:
        from pipeline.salus_trades import fetch_salus_trades

    salus_trades_data = timed_call(
        source_status,
        "salus_trades_rpc",
        lambda: fetch_salus_trades(prev_snapshot_path=OUTPUT_PATH),
    )

    # 3. DefiLlama (Chain TVL + Protocols + Historical Chain TVL)
    llama_data = timed_call(source_status, "defillama", fetch_defillama)

    # 4. CEX Market & Derivatives (per-venue fault isolation)
    venues = {
        "binance": timed_call(source_status, "cex_binance", fetch_binance),
        "okx": timed_call(source_status, "cex_okx", fetch_okx),
        "bybit": timed_call(source_status, "cex_bybit", fetch_bybit),
        "bitfinex": timed_call(source_status, "cex_bitfinex", fetch_bitfinex),
    }

    # 5. Dead iota-trade-scanner.net DNS polling removed (saves ~11s/run); registry_summary is local SoT

    # 6. Optional Sentio SQL backfill (Genesis-to-present complete UTC rollups)
    active_validators_live = (
        rpc_data["staking_and_decentralization"]["validators"] if rpc_data else None
    )
    prelim_spot_prices = [
        v["spot_price_usd"]
        for v in venues.values()
        if v is not None and v.get("spot_price_usd") is not None
    ]
    prelim_spot_usd = round(statistics.median(prelim_spot_prices), 6) if prelim_spot_prices else None
    if prelim_spot_usd is None:
        wf_spot = timed_call(
            source_status,
            "iota_spot_price_waterfall",
            lambda: _import_collector("macro_validators_live").fetch_iota_spot_price("IOTA"),
        )
        if isinstance(wf_spot, dict) and wf_spot.get("price_usd"):
            prelim_spot_usd = float(wf_spot["price_usd"])

    sentio_data = fetch_sentio_optional(
        source_status,
        entities_doc,
        cex_doc,
        genesis_whales_doc,
        active_validators=active_validators_live,
        pkg_index=pkg_index,
        spot_price_usd=prelim_spot_usd,
        iota_daily_closes=binance_iota_klines,
    )

    # Extract internal Sentio helper payloads cleanly before serialization
    sentio_storage_deltas = (
        sentio_data.pop("_storage_daily_deltas", None)
        if isinstance(sentio_data, dict)
        else None
    )
    sentio_rm_vault_daily = (
        sentio_data.pop("_rm_vault_daily", None)
        if isinstance(sentio_data, dict)
        else None
    )
    sentio_whale_deltas = (
        sentio_data.pop("_genesis_whale_deltas", None)
        if isinstance(sentio_data, dict)
        else None
    )
    sentio_whale_dossiers = (
        sentio_data.pop("_genesis_whale_dossiers", None)
        if isinstance(sentio_data, dict)
        else None
    )
    jumbo_anchor_telemetry = (
        sentio_data.pop("_jumbo_anchor_telemetry", None)
        if isinstance(sentio_data, dict)
        else None
    )
    dynamic_pkg_counts = (
        sentio_data.pop("_dynamic_pkg_counts", None)
        if isinstance(sentio_data, dict)
        else None
    )
    wave3_raw = (
        sentio_data.pop("_wave3_enrichment", None)
        if isinstance(sentio_data, dict)
        else None
    )
    wave4_raw = (
        sentio_data.pop("_wave4_enrichment", None)
        if isinstance(sentio_data, dict)
        else None
    )
    wave9_deep_sentio = (
        sentio_data.pop("_wave9_deep_sentio", None)
        if isinstance(sentio_data, dict)
        else None
    )
    extra_rm_mids = sorted(
        {
            normalize_addr(r.get("market_id"))
            for r in ((wave4_raw or {}).get("rm_trade_chunk_rows") or [])
            if r.get("market_id")
        }
    )
    rm_rpc_markets = timed_call(
        source_status,
        "iota_rm_rpc_markets",
        lambda: fetch_real_markets_rpc_markets(extra_rm_mids),
    )

    partial_today_utc_str = (
        ((sentio_data.get("partial_today_utc") or {}).get("date_utc"))
        if isinstance(sentio_data, dict) and sentio_data.get("status") == "ok"
        else None
    ) or datetime.now(timezone.utc).strftime("%Y-%m-%d")
    last_complete_day_utc_str = (
        ((sentio_data.get("source") or {}).get("last_complete_utc_day"))
        if isinstance(sentio_data, dict) and sentio_data.get("status") == "ok"
        else None
    ) or (
        datetime.strptime(partial_today_utc_str, "%Y-%m-%d").date() - timedelta(days=1)
    ).strftime("%Y-%m-%d")

    # Direct-RPC fallback for JUMBO BLOCK anchor_telemetry when Sentio is unavailable
    if jumbo_anchor_telemetry is None:
        jb_ent_fallback = next(
            (e for e in entities_doc.get("entities", []) if e.get("id") == "jumbo-block"),
            None,
        )
        if jb_ent_fallback is not None:
            jumbo_anchor_telemetry = timed_call(
                source_status,
                "jumbo_block_rpc_events_fallback",
                lambda: fetch_jumbo_block_anchor_telemetry_rpc_fallback(
                    jb_ent_fallback,
                    partial_today_utc_str,
                    last_complete_day_utc_str,
                ),
            )

    # --- Derived Monetary Reality, Storage Fund History & Multi-Window Deflation Check ---
    deflation_check: dict[str, Any] | None = None
    deflation_windows: dict[str, Any] = {}
    storage_fund_section = dict(rpc_data["storage_fund"]) if rpc_data else {}
    storage_fund_history: list[dict[str, Any]] = []
    if gql_epochs and gql_epochs.get("storage_fund_history"):
        storage_fund_history = [
            row
            for row in gql_epochs["storage_fund_history"]
            if str(row.get("d") or "") < partial_today_utc_str
        ]
    elif rpc_data and sentio_storage_deltas and sentio_storage_deltas.get("complete_rows"):
        # Fallback: walk backwards from live RPC storage fund balance using Sentio net deltas
        cur_bal = float(rpc_data["storage_fund"]["total_locked_iota"]) - float(
            sentio_storage_deltas.get("partial_today_delta_iota") or 0.0
        )
        rev_rows: list[dict[str, Any]] = []
        for sdr in reversed(sentio_storage_deltas["complete_rows"]):
            d_str = str(sdr["d"])
            if d_str >= partial_today_utc_str:
                continue
            delta_val = float(sdr["net_delta_iota"])
            rev_rows.append(
                {
                    "d": d_str,
                    "net_delta_iota": compact_num(delta_val, 2),
                    "balance_iota": compact_num(max(0.0, cur_bal), 2),
                }
            )
            cur_bal -= delta_val
        storage_fund_history = list(reversed(rev_rows))

    if rpc_data and gql_epochs and gql_epochs.get("_detailed_epochs_all"):
        all_eps_det = gql_epochs["_detailed_epochs_all"]
        latest_ep = all_eps_det[-1]
        storage_fund_section.update(
            {
                "latest_completed_epoch_id": latest_ep["epoch_id"],
                "latest_epoch_inflow_iota": latest_ep["storage_fund_inflow_iota"],
                "latest_epoch_outflow_iota": latest_ep["storage_fund_outflow_iota"],
                "latest_epoch_net_inflow_iota": latest_ep["storage_fund_net_inflow_iota"],
            }
        )

        total_supply_iota = rpc_data["supply"]["total_supply_iota"]
        nom_apy_pct = rpc_data["staking_and_decentralization"]["stake_weighted_apy_pct"]
        for wkey, wlen in (("7d", 7), ("30d", 30), ("90d", 90), ("180d", 180), ("all", None)):
            sub = all_eps_det if wlen is None else all_eps_det[-wlen:]
            win = _compute_deflation_window(sub, total_supply_iota, nom_apy_pct)
            if win is not None:
                deflation_windows[wkey] = win
        deflation_check = deflation_windows.get("7d")

    # --- Derived Market Reference Price & Aggregates ---
    spot_prices = [
        v["spot_price_usd"]
        for v in venues.values()
        if v is not None and v.get("spot_price_usd") is not None
    ]
    ref_price_usd = round(statistics.median(spot_prices), 6) if spot_prices else prelim_spot_usd

    total_oi_iota = sum(
        (v.get("perp_open_interest_iota") or 0.0) for v in venues.values() if v is not None
    )
    total_oi_usd = sum(
        (v.get("perp_open_interest_usd") or 0.0) for v in venues.values() if v is not None
    )
    total_spot_vol_usd = sum(
        (v.get("spot_volume_24h_usd") or 0.0) for v in venues.values() if v is not None
    )
    total_perp_vol_usd = sum(
        (v.get("perp_volume_24h_usd") or 0.0) for v in venues.values() if v is not None
    )
    oi_weighted_funding = (
        sum(
            (v.get("perp_open_interest_usd") or 0.0) * (v.get("funding_rate_8h_pct") or 0.0)
            for v in venues.values()
            if v is not None
        )
        / total_oi_usd
        if total_oi_usd > 0
        else None
    )

    # --- Derived DeFi & Bridge TVL Gap ---
    defi_section: dict[str, Any] = {}
    if llama_data and rpc_data:
        sv = rpc_data["onchain_stablecoins_and_vaults"]
        rm_total_usd = round(
            sv["real_markets_primary_vault_usdt0_usd"]
            + sv["real_markets_secondary_vault_usdt0_usd"],
            2,
        )
        rep_chain_tvl = llama_data["reported_chain_tvl_usd"]
        adj_chain_tvl = round(rep_chain_tvl + rm_total_usd, 2)
        adj_incl_lst = round(llama_data["defi_incl_lst_tvl_usd"] + rm_total_usd, 2)
        tvl_gap_pct = (
            round((rm_total_usd / adj_chain_tvl) * 100.0, 2) if adj_chain_tvl > 0 else 0.0
        )
        usdt0_supply = sv["usdt0_supply_usd"]
        vusd_supply = sv["vusd_supply_usd"]

        # Filter DefiLlama historical TVL strictly to complete UTC days (< partial_today_utc_str)
        llama_hist_complete = [
            pt
            for pt in (llama_data.get("historical_tvl") or [])
            if str(pt.get("date_utc") or "") < partial_today_utc_str
        ]

        # Reconstruct exact daily REAL Markets USDT0 collateral vault trajectory
        real_markets_usdt0_history: list[dict[str, Any]] = []
        rm_vault_meta: dict[str, Any] = {}
        if sentio_rm_vault_daily and sentio_rm_vault_daily.get("complete_rows"):
            rm_by_day: dict[str, dict[str, float]] = {}
            for vr in sentio_rm_vault_daily["complete_rows"]:
                d_str = str(vr["day_utc"])
                if d_str >= partial_today_utc_str:
                    continue
                bucket = rm_by_day.setdefault(
                    d_str, {"p": 0.0, "s": 0.0, "dep": 0.0, "wd": 0.0}
                )
                if vr["vault"] == "primary":
                    bucket["p"] += float(vr["net_delta_usd"])
                elif vr["vault"] == "secondary":
                    bucket["s"] += float(vr["net_delta_usd"])
                bucket["dep"] += float(vr["deposit_usd"])
                bucket["wd"] += float(vr["withdraw_usd"])

            if rm_by_day:
                first_rm_day = min(rm_by_day)
                end_rm_day = max(max(rm_by_day), last_complete_day_utc_str)
                partial_p = float(
                    sentio_rm_vault_daily.get("partial_today_primary_delta_usd") or 0.0
                )
                partial_s = float(
                    sentio_rm_vault_daily.get("partial_today_secondary_delta_usd") or 0.0
                )
                # Walk backwards from live RPC balance (after backing out partial today)
                end_p_bal = float(sv["real_markets_primary_vault_usdt0_usd"]) - partial_p
                end_s_bal = float(sv["real_markets_secondary_vault_usdt0_usd"]) - partial_s
                forward_tot = sum(b["p"] + b["s"] for b in rm_by_day.values()) + partial_p + partial_s
                reconcil_diff = compact_num(rm_total_usd - forward_tot, 2)

                rm_dates = _date_list_inclusive(first_rm_day, end_rm_day)
                cur_p = end_p_bal
                cur_s = end_s_bal
                rev_rm: list[dict[str, Any]] = []
                for d_str in reversed(rm_dates):
                    b = rm_by_day.get(d_str) or {"p": 0.0, "s": 0.0, "dep": 0.0, "wd": 0.0}
                    p_disp = 0.0 if abs(cur_p) < 0.01 else max(0.0, cur_p)
                    s_disp = 0.0 if abs(cur_s) < 0.01 else max(0.0, cur_s)
                    rev_rm.append(
                        {
                            "d": d_str,
                            "deposit_usd": compact_num(b["dep"], 2),
                            "withdraw_usd": compact_num(b["wd"], 2),
                            "net_delta_usd": compact_num(b["p"] + b["s"], 2),
                            "primary_usd": compact_num(p_disp, 2),
                            "secondary_usd": compact_num(s_disp, 2),
                            "balance_usd": compact_num(p_disp + s_disp, 2),
                        }
                    )
                    cur_p -= b["p"]
                    cur_s -= b["s"]
                real_markets_usdt0_history = list(reversed(rev_rm))
                peak_rm = max(
                    (float(r["balance_usd"]) for r in real_markets_usdt0_history),
                    default=0.0,
                )
                rm_vault_meta = {
                    "first_deposit_date_utc": first_rm_day,
                    "peak_balance_usd": round(peak_rm, 2),
                    "reconciliation_diff_usd": reconcil_diff,
                    "partial_today_delta_usd": round(partial_p + partial_s, 2),
                }

        # Combined Historical TVL (DefiLlama + REAL Markets USDT0 Vaults, complete UTC days)
        rm_bal_by_day = {
            r["d"]: float(r["balance_usd"]) for r in real_markets_usdt0_history
        }
        llama_tvl_by_day = {
            str(pt["date_utc"]): float(pt["tvl_usd"]) for pt in llama_hist_complete
        }
        combined_tvl_history: list[dict[str, Any]] = []
        if llama_tvl_by_day or rm_bal_by_day:
            start_tvl_day = min(list(llama_tvl_by_day) + list(rm_bal_by_day))
            end_tvl_day = max(
                list(llama_tvl_by_day) + list(rm_bal_by_day) + [last_complete_day_utc_str]
            )
            if end_tvl_day >= partial_today_utc_str:
                end_tvl_day = last_complete_day_utc_str
            last_dl = 0.0
            for d_str in _date_list_inclusive(start_tvl_day, end_tvl_day):
                if d_str in llama_tvl_by_day:
                    last_dl = llama_tvl_by_day[d_str]
                rm_val = rm_bal_by_day.get(d_str, 0.0)
                combined_tvl_history.append(
                    {
                        "d": d_str,
                        "defillama_tvl_usd": compact_num(last_dl, 2),
                        "real_markets_usdt0_usd": compact_num(rm_val, 2),
                        "combined_tvl_usd": compact_num(last_dl + rm_val, 2),
                    }
                )

        # --- Direct-RPC DeFi Upgrade (Swirl, TokenLabs, Virtue) & Pools Finance Audit ---
        dl_proto_by_slug = {
            str(p.get("slug") or "").lower(): p for p in (llama_data.get("defi_protocols") or [])
        }
        direct_rpc_protocols: dict[str, Any] = {
            "real_markets": {
                "name": "REAL Markets",
                "slug": "real-markets",
                "category": "Perpetuals",
                "data_source": "direct_rpc",
                "tvl_usd": rm_total_usd,
                "primary_vault_usdt0_usd": sv["real_markets_primary_vault_usdt0_usd"],
                "secondary_vault_usdt0_usd": sv["real_markets_secondary_vault_usdt0_usd"],
                "primary_vault_object_id": sv["real_markets_primary_vault_id"],
                "secondary_vault_object_id": sv["real_markets_secondary_vault_id"],
            }
        }
        sw_rate = 1.0
        tl_rate = 1.0
        sw_tvl_usd: float | None = None
        tl_tvl_usd: float | None = None
        virtue_tvl_usd: float | None = None
        virtue_breakdown: list[dict[str, Any]] = []
        lst_tvl_breakdown: list[dict[str, Any]] = []
        direct_rpc_lst_total_usd: float | None = None

        if defi_direct_rpc and ref_price_usd is not None:
            sw = defi_direct_rpc["swirl"]
            tl = defi_direct_rpc["tokenlabs"]
            sw_rate = float(sw["exchange_rate_iota_per_stiota"])
            tl_rate = float(tl["exchange_rate_iota_per_viota"])
            sw_iota = float(sw["underlying_iota"])
            tl_iota = float(tl["underlying_iota"])
            sw_tvl_usd = round(sw_iota * ref_price_usd, 2)
            tl_tvl_usd = round(tl_iota * ref_price_usd, 2)

            idunn_rpc_s = defi_direct_rpc.get("idunn_staking") or {}
            idunn_pool_r = idunn_rpc_s.get("idunn") or {}
            baldur_pool_r = idunn_rpc_s.get("baldur") or {}
            idunn_iota = float(idunn_pool_r.get("total_staked_iota") or 0.0)
            baldur_iota = float(baldur_pool_r.get("total_staked_iota") or 0.0)
            idunn_tvl_usd = round(idunn_iota * ref_price_usd, 2)
            baldur_tvl_usd = round(baldur_iota * ref_price_usd, 2)

            lst_tvl_breakdown = [
                {
                    "id": "tokenlabs",
                    "name": "TokenLabs",
                    "symbol": "vIOTA",
                    "tvl_usd": tl_tvl_usd,
                    "tvl_iota": round(tl_iota, 2),
                    "source": "direct_rpc",
                    "route_hash": "#defi/lst-staking",
                },
                {
                    "id": "swirl",
                    "name": "Swirl",
                    "symbol": "stIOTA",
                    "tvl_usd": sw_tvl_usd,
                    "tvl_iota": round(sw_iota, 2),
                    "source": "direct_rpc",
                    "route_hash": "#defi/lst-staking",
                },
                {
                    "id": "idunn-idunn",
                    "name": "Idunn Staking",
                    "symbol": "IDUNN",
                    "tvl_usd": idunn_tvl_usd,
                    "tvl_iota": round(idunn_iota, 2),
                    "source": "direct_rpc",
                    "route_hash": "#defi/lst-staking",
                },
                {
                    "id": "idunn-baldur",
                    "name": "Idunn Staking",
                    "symbol": "BALDUR",
                    "tvl_usd": baldur_tvl_usd,
                    "tvl_iota": round(baldur_iota, 2),
                    "source": "direct_rpc",
                    "route_hash": "#defi/lst-staking",
                },
            ]
            lst_tvl_breakdown.sort(key=lambda x: float(x["tvl_usd"]), reverse=True)
            direct_rpc_lst_total_usd = round(sum(float(x["tvl_usd"]) for x in lst_tvl_breakdown), 2)
            adj_incl_lst = round(adj_chain_tvl + direct_rpc_lst_total_usd, 2)

            direct_rpc_protocols["swirl"] = {
                "name": "Swirl",
                "slug": "swirl",
                "category": "Liquid Staking",
                "data_source": "direct_rpc",
                "tvl_usd": sw_tvl_usd,
                "defillama_tvl_usd": (dl_proto_by_slug.get("swirl") or {}).get("tvl_usd"),
                **sw,
            }
            direct_rpc_protocols["tokenlabs"] = {
                "name": "TokenLabs",
                "slug": "tokenlabs",
                "category": "Liquid Staking",
                "data_source": "direct_rpc",
                "tvl_usd": tl_tvl_usd,
                "defillama_tvl_usd": (dl_proto_by_slug.get("tokenlabs") or {}).get("tvl_usd"),
                **tl,
            }

            asset_prices = {
                "IOTA": ref_price_usd,
                "stIOTA": ref_price_usd * sw_rate,
                "vIOTA": ref_price_usd * tl_rate,
                "iBTC": float(btc_ref_price_usd) if btc_ref_price_usd is not None else 0.0,
            }
            v_tot_usd = 0.0
            v_tot_minted = 0.0
            for vrow in defi_direct_rpc.get("virtue_vaults") or []:
                asym = str(vrow["asset"])
                apx = asset_prices.get(asym, 0.0)
                val_usd = round(float(vrow["amount"]) * apx, 2)
                v_tot_usd += val_usd
                v_tot_minted += float(vrow["vusd_minted_usd"])
                virtue_breakdown.append(
                    {
                        **vrow,
                        "price_usd": round(apx, 6),
                        "value_usd": val_usd,
                    }
                )
            virtue_tvl_usd = round(v_tot_usd, 2)
            direct_rpc_protocols["virtue"] = {
                "name": "Virtue",
                "slug": "virtue",
                "category": "CDP",
                "data_source": "direct_rpc",
                "tvl_usd": virtue_tvl_usd,
                "defillama_tvl_usd": (dl_proto_by_slug.get("virtue") or {}).get("tvl_usd"),
                "total_vusd_minted_vaults_usd": round(v_tot_minted, 2),
                "btc_reference_price_usd": round(float(btc_ref_price_usd), 2)
                if btc_ref_price_usd is not None
                else None,
                "collateral_breakdown": virtue_breakdown,
            }

        pools_finance_rpc_audit: dict[str, Any] | None = None
        pf_dl_tvl = float((dl_proto_by_slug.get("pools-finance") or {}).get("tvl_usd") or 0.0)
        if pools_finance_nodes is not None and ref_price_usd is not None:
            known_assets: dict[str, tuple[str, int, float]] = {
                "0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA": (
                    "IOTA",
                    9,
                    ref_price_usd,
                ),
                "0x2::iota::IOTA": ("IOTA", 9, ref_price_usd),
                STIOTA_COIN_TYPE: ("stIOTA", 9, ref_price_usd * sw_rate),
                VIOTA_COIN_TYPE: ("vIOTA", 9, ref_price_usd * tl_rate),
                USDT0_COIN_TYPE: ("USDT0", 6, 1.0),
            }
            if btc_ref_price_usd is not None:
                known_assets[IBTC_COIN_TYPE] = ("iBTC", 10, float(btc_ref_price_usd))

            # First pass: compute VUSD AMM spot price from the IOTA/VUSD pool
            vusd_amm_spot: float | None = None
            parsed_pools: list[tuple[str, str, str, int, int]] = []
            for pnode in pools_finance_nodes:
                paddr = normalize_addr(pnode.get("address"))
                contents = ((pnode.get("asMoveObject") or {}).get("contents") or {})
                trepr = str((contents.get("type") or {}).get("repr") or "")
                m = re.search(r"Pool<([^,]+),\s*([^>]+)>", trepr)
                if not m:
                    continue
                ta, tb = m.group(1).strip(), m.group(2).strip()
                pjson = contents.get("json") or {}
                va = int((pjson.get("coin_a") or {}).get("value") or 0)
                vb = int((pjson.get("coin_b") or {}).get("value") or 0)
                parsed_pools.append((paddr, ta, tb, va, vb))
                if ta.endswith("::iota::IOTA") and tb == VUSD_COIN_TYPE and vb > 0 and va > 0:
                    vusd_amm_spot = ((va / 1e9) * ref_price_usd) / (vb / 1e6)
                elif tb.endswith("::iota::IOTA") and ta == VUSD_COIN_TYPE and va > 0 and vb > 0:
                    vusd_amm_spot = ((vb / 1e9) * ref_price_usd) / (va / 1e6)

            direct_major_tvl = 0.0
            direct_incl_vusd_tvl = 0.0
            major_pools_out: list[dict[str, Any]] = []
            for paddr, ta, tb, va, vb in parsed_pools:
                ka = known_assets.get(ta)
                kb = known_assets.get(tb)
                sa = ka[0] if ka else ("VUSD" if ta == VUSD_COIN_TYPE else ta.split("::")[-1])
                sb = kb[0] if kb else ("VUSD" if tb == VUSD_COIN_TYPE else tb.split("::")[-1])
                amt_a = va / (10 ** ka[1]) if ka else (va / 1e6 if ta == VUSD_COIN_TYPE else None)
                amt_b = vb / (10 ** kb[1]) if kb else (vb / 1e6 if tb == VUSD_COIN_TYPE else None)
                usd_a_major = (amt_a * ka[2]) if (ka and amt_a is not None) else 0.0
                usd_b_major = (amt_b * kb[2]) if (kb and amt_b is not None) else 0.0
                pool_major_usd = usd_a_major + usd_b_major
                vusd_leg_usd = 0.0
                if vusd_amm_spot is not None:
                    if ta == VUSD_COIN_TYPE and amt_a is not None:
                        vusd_leg_usd += amt_a * vusd_amm_spot
                    if tb == VUSD_COIN_TYPE and amt_b is not None:
                        vusd_leg_usd += amt_b * vusd_amm_spot
                pool_incl_vusd = pool_major_usd + vusd_leg_usd
                direct_major_tvl += pool_major_usd
                direct_incl_vusd_tvl += pool_incl_vusd
                if pool_incl_vusd >= 50.0:
                    major_pools_out.append(
                        {
                            "pool_id": paddr,
                            "pair": f"{sa}/{sb}",
                            "coin_a_symbol": sa,
                            "coin_a_amount": compact_num(amt_a, 4) if amt_a is not None else None,
                            "coin_b_symbol": sb,
                            "coin_b_amount": compact_num(amt_b, 4) if amt_b is not None else None,
                            "major_reserves_usd": compact_num(pool_major_usd, 2),
                            "incl_vusd_usd": compact_num(pool_incl_vusd, 2),
                        }
                    )
            major_pools_out.sort(key=lambda x: float(x["incl_vusd_usd"]), reverse=True)
            omitted_major_usd = max(0.0, direct_major_tvl - pf_dl_tvl)
            pools_finance_rpc_audit = {
                "data_source": "defillama_plus_direct_rpc_audit",
                "total_pools": len(parsed_pools),
                "defillama_tvl_usd": round(pf_dl_tvl, 2),
                "direct_rpc_major_tvl_usd": round(direct_major_tvl, 2),
                "omitted_major_pools_usd": round(omitted_major_usd, 2),
                "vusd_amm_spot_price_usd": round(vusd_amm_spot, 4)
                if vusd_amm_spot is not None
                else None,
                "direct_rpc_incl_vusd_amm_usd": round(direct_incl_vusd_tvl, 2),
                "major_pools": major_pools_out,
                "note": (
                    "Pools Finance headline retains DefiLlama TVL while this direct GraphQL audit "
                    "inspects all 14 live amm_swap::Pool objects. Verified non-VUSD major-asset "
                    "reserves (IOTA, stIOTA, vIOTA, USDT0, iBTC) exceed DefiLlama by "
                    "omitted_major_pools_usd (primarily IOTA/vIOTA and IOTA/USDT0 pools); VUSD "
                    "trades below $1 peg on-chain at vusd_amm_spot_price_usd."
                ),
            }

        # Enrich defillama_protocols with transparent data_source tags & live Direct-RPC metrics
        enriched_protocols: list[dict[str, Any]] = []
        for p in llama_data.get("defi_protocols") or []:
            slug = str(p.get("slug") or "").lower()
            item = dict(p)
            item["defillama_tvl_usd"] = round(float(p.get("tvl_usd") or 0.0), 2)
            if slug == "swirl" and sw_tvl_usd is not None:
                item["data_source"] = "direct_rpc"
                item["direct_rpc_tvl_usd"] = sw_tvl_usd
                item["tvl_usd"] = sw_tvl_usd
                item["exchange_rate_iota_per_stiota"] = defi_direct_rpc["swirl"][
                    "exchange_rate_iota_per_stiota"
                ]
                item["underlying_iota"] = defi_direct_rpc["swirl"]["underlying_iota"]
            elif slug == "tokenlabs" and tl_tvl_usd is not None:
                item["data_source"] = "direct_rpc"
                item["direct_rpc_tvl_usd"] = tl_tvl_usd
                item["tvl_usd"] = tl_tvl_usd
                item["exchange_rate_iota_per_viota"] = defi_direct_rpc["tokenlabs"][
                    "exchange_rate_iota_per_viota"
                ]
                item["underlying_iota"] = defi_direct_rpc["tokenlabs"]["underlying_iota"]
            elif slug == "virtue" and virtue_tvl_usd is not None:
                item["data_source"] = "direct_rpc"
                item["direct_rpc_tvl_usd"] = virtue_tvl_usd
                item["tvl_usd"] = virtue_tvl_usd
                item["collateral_breakdown"] = virtue_breakdown
            elif slug == "pools-finance" and pools_finance_rpc_audit is not None:
                item["data_source"] = "defillama_plus_direct_rpc_audit"
                item["direct_rpc_major_tvl_usd"] = pools_finance_rpc_audit[
                    "direct_rpc_major_tvl_usd"
                ]
                item["omitted_major_pools_usd"] = pools_finance_rpc_audit[
                    "omitted_major_pools_usd"
                ]
            else:
                item["data_source"] = "defillama"
            enriched_protocols.append(item)
        enriched_protocols.sort(key=lambda x: float(x.get("tvl_usd") or 0.0), reverse=True)

        defi_section = {
            "defillama_reported_chain_tvl_usd": rep_chain_tvl,
            "defillama_defi_incl_lst_tvl_usd": llama_data["defi_incl_lst_tvl_usd"],
            "defillama_protocols": enriched_protocols,
            "direct_rpc_protocols": direct_rpc_protocols,
            "pools_finance_rpc_audit": pools_finance_rpc_audit,
            "historical_tvl": llama_hist_complete,
            "real_markets_usdt0_history": real_markets_usdt0_history,
            "combined_tvl_history": combined_tvl_history,
            "unindexed_real_markets_vaults": {
                "data_source": "direct_rpc",
                "primary_vault_object_id": sv["real_markets_primary_vault_id"],
                "primary_vault_usdt0_usd": sv["real_markets_primary_vault_usdt0_usd"],
                "secondary_vault_object_id": sv["real_markets_secondary_vault_id"],
                "secondary_vault_usdt0_usd": sv["real_markets_secondary_vault_usdt0_usd"],
                "total_unindexed_usdt0_usd": rm_total_usd,
                **rm_vault_meta,
            },
            "adjusted_chain_tvl_usd": adj_chain_tvl,
            "direct_rpc_lst_total_usd": direct_rpc_lst_total_usd,
            "lst_tvl_breakdown": lst_tvl_breakdown,
            "adjusted_total_defi_incl_lst_usd": adj_incl_lst,
            "defillama_tvl_gap_pct": tvl_gap_pct,
            "stablecoins_onchain": {
                "usdt0": {
                    "supply_usd": usdt0_supply,
                    "decimals": 6,
                    "source_object_id": sv["usdt0_oft_object_id"],
                    "real_markets_vault_share_pct": round((rm_total_usd / usdt0_supply) * 100.0, 2)
                    if usdt0_supply > 0
                    else 0.0,
                },
                "vusd": {
                    "supply_usd": vusd_supply,
                    "decimals": 6,
                    "coin_type": VUSD_COIN_TYPE,
                    "amm_spot_price_usd": (
                        pools_finance_rpc_audit.get("vusd_amm_spot_price_usd")
                        if pools_finance_rpc_audit
                        else None
                    ),
                },
                "combined_tracked_stablecoins_usd": round(usdt0_supply + vusd_supply, 2),
            },
        }

    # --- Derived Exchange Custody (Strict Named vs. Unattributed Cluster Separation) ---
    cex_balances = rpc_data["cex_wallet_balances_iota"] if rpc_data else {}
    circ_iota = rpc_data["supply"]["circulating_supply_iota"] if rpc_data else 0.0
    exchanges_out = []
    verified_exch_count = 0
    partial_legacy_exch_count = 0
    pending_exch_count = 0
    verified_wallet_count = 0
    total_named_cex_iota = 0.0

    for exch in cex_doc.get("exchanges", []):
        status = exch.get("status")
        has_live_balance = status in ("verified_live", "partial_legacy_only")
        if status == "verified_live":
            verified_exch_count += 1
        elif status == "partial_legacy_only":
            partial_legacy_exch_count += 1
        else:
            pending_exch_count += 1

        wallets_out = []
        exch_sum_iota = 0.0
        for w in exch.get("wallets", []):
            bal_iota = round(cex_balances.get(w["address"], 0.0), 4)
            exch_sum_iota += bal_iota
            verified_wallet_count += 1
            wallets_out.append(
                {
                    "label": w["label"],
                    "address": w["address"],
                    "role": w.get("role"),
                    "iotascan_url": f"https://iotascan.com/mainnet/account/{w['address']}",
                    "balance_iota": bal_iota,
                    "balance_usd": round(bal_iota * ref_price_usd, 2)
                    if ref_price_usd is not None
                    else None,
                }
            )
        if has_live_balance:
            total_named_cex_iota += exch_sum_iota
        exchanges_out.append(
            {
                "id": exch["id"],
                "name": exch["name"],
                "status": status,
                "source_type": exch.get("source_type"),
                "source_url": exch.get("source_url"),
                "notes": exch.get("notes"),
                "liquid_balance_iota": round(exch_sum_iota, 4) if has_live_balance else None,
                "liquid_balance_usd": round(exch_sum_iota * ref_price_usd, 2)
                if (has_live_balance and ref_price_usd is not None)
                else None,
                "pct_of_circulating": round((exch_sum_iota / circ_iota) * 100.0, 4)
                if (has_live_balance and circ_iota > 0)
                else None,
                "wallets": wallets_out,
                "excluded_addresses": exch.get("excluded_addresses", []),
            }
        )

    clusters_out = []
    cluster_wallet_count = 0
    total_clusters_iota = 0.0
    for cl in cex_doc.get("unattributed_clusters", []):
        cl_wallets_out = []
        cl_sum_iota = 0.0
        for w in cl.get("wallets", []):
            bal_iota = round(cex_balances.get(w["address"], 0.0), 4)
            cl_sum_iota += bal_iota
            cluster_wallet_count += 1
            cl_wallets_out.append(
                {
                    "label": w["label"],
                    "address": w["address"],
                    "role": w.get("role"),
                    "iotascan_url": f"https://iotascan.com/mainnet/account/{w['address']}",
                    "balance_iota": bal_iota,
                    "balance_usd": round(bal_iota * ref_price_usd, 2)
                    if ref_price_usd is not None
                    else None,
                }
            )
        total_clusters_iota += cl_sum_iota
        primary_hot = cl.get("primary_hot_wallet") or (
            cl_wallets_out[0]["address"] if cl_wallets_out else ""
        )
        clusters_out.append(
            {
                "id": cl["id"],
                "name": cl["name"],
                "status": cl.get("status", "unattributed_cluster"),
                "primary_hot_wallet": primary_hot,
                "iotascan_url": f"https://iotascan.com/mainnet/account/{primary_hot}",
                "wallet_count": len(cl_wallets_out),
                "fingerprint": cl.get("fingerprint", ""),
                "liquid_balance_iota": round(cl_sum_iota, 4),
                "liquid_balance_usd": round(cl_sum_iota * ref_price_usd, 2)
                if ref_price_usd is not None
                else None,
                "pct_of_circulating": round((cl_sum_iota / circ_iota) * 100.0, 4)
                if circ_iota > 0
                else 0.0,
                "wallets": cl_wallets_out,
                "excluded_addresses": cl.get("excluded_addresses", []),
            }
        )

    named_coverage_pct = (
        round((total_named_cex_iota / circ_iota) * 100.0, 4) if circ_iota > 0 else 0.0
    )
    clusters_coverage_pct = (
        round((total_clusters_iota / circ_iota) * 100.0, 4) if circ_iota > 0 else 0.0
    )
    combined_all_tracked_iota = total_named_cex_iota + total_clusters_iota
    combined_coverage_pct = (
        round((combined_all_tracked_iota / circ_iota) * 100.0, 4) if circ_iota > 0 else 0.0
    )

    # --- Derived Genesis Whales, Foundation Timelocks & Large Stakers ---
    whale_rpc_map = (rpc_data.get("genesis_whale_balances_iota") or {}) if rpc_data else {}
    total_supply_for_whales = (
        float(rpc_data["supply"]["total_supply_iota"]) if rpc_data and rpc_data.get("supply") else 0.0
    )
    whales_out: list[dict[str, Any]] = []
    whale_cat_counts: Counter[str] = Counter()
    whale_cat_iota: defaultdict[str, float] = defaultdict(float)
    whale_tot_liq = 0.0
    whale_tot_stk = 0.0
    whale_tot_tl = 0.0

    end_complete_date_obj = datetime.strptime(last_complete_day_utc_str, "%Y-%m-%d").date()
    weekly_dates_53 = [
        (end_complete_date_obj - timedelta(days=7 * (52 - i))).strftime("%Y-%m-%d")
        for i in range(53)
    ]

    for w in genesis_whales_doc.get("wallets") or []:
        w_addr = normalize_addr(w.get("address"))
        w_cat = str(w.get("category") or "unknown")
        rpc_bal = whale_rpc_map.get(w_addr) or {}
        liq = round(float(rpc_bal.get("liquid_iota") or 0.0), 4)
        stk = round(float(rpc_bal.get("staked_iota") or 0.0), 4)
        tl = round(float(rpc_bal.get("timelocked_iota") or 0.0), 4)
        tot = round(liq + stk + tl, 4)

        whale_tot_liq += liq
        whale_tot_stk += stk
        whale_tot_tl += tl
        whale_cat_counts[w_cat] += 1
        whale_cat_iota[w_cat] += tot

        s_info = (sentio_whale_deltas or {}).get(w_addr) if isinstance(sentio_whale_deltas, dict) else None
        d_raw = (
            (sentio_whale_dossiers or {}).get(w_addr)
            if isinstance(sentio_whale_dossiers, dict)
            else None
        )
        # Walk backwards from live RPC liquid balance (backing out partial today) to build 53 weekly points
        partial_w_delta = float((d_raw or {}).get("partial_today_delta_iota") or 0.0)
        end_complete_bal = max(0.0, liq - partial_w_delta)
        daily_deltas_w: dict[str, float] = (d_raw or {}).get("daily_deltas_complete") or {}
        rev_weekly: list[dict[str, Any]] = []
        cur_w_bal = end_complete_bal
        for idx_rev in range(len(weekly_dates_53) - 1, -1, -1):
            wk_day = weekly_dates_53[idx_rev]
            bal_disp = 0.0 if abs(cur_w_bal) < 0.005 else max(0.0, cur_w_bal)
            rev_weekly.append({"d": wk_day, "bal_iota": compact_num(bal_disp, 2)})
            if idx_rev > 0:
                prev_wk_day = weekly_dates_53[idx_rev - 1]
                # Subtract deltas strictly in (prev_wk_day, wk_day] to move back to prev_wk_day EOD
                step_delta = sum(
                    dv
                    for d_k, dv in daily_deltas_w.items()
                    if prev_wk_day < d_k <= wk_day
                )
                cur_w_bal -= step_delta
        weekly_traj_53 = list(reversed(rev_weekly))

        dossier_obj: dict[str, Any] = {
            "inflow_30d_iota": d_raw["inflow_30d_iota"] if d_raw else 0,
            "outflow_30d_iota": d_raw["outflow_30d_iota"] if d_raw else 0,
            "delta_30d_iota": d_raw["delta_30d_iota"] if d_raw else 0,
            "inflow_180d_iota": d_raw["inflow_180d_iota"] if d_raw else 0,
            "outflow_180d_iota": d_raw["outflow_180d_iota"] if d_raw else 0,
            "delta_180d_iota": d_raw["delta_180d_iota"] if d_raw else 0,
            "inflow_360d_iota": d_raw["inflow_360d_iota"] if d_raw else 0,
            "outflow_360d_iota": d_raw["outflow_360d_iota"] if d_raw else 0,
            "delta_360d_iota": d_raw["delta_360d_iota"] if d_raw else 0,
            "weekly_trajectory_360d": weekly_traj_53,
            "staking_timelock_ops_360d": d_raw["staking_timelock_ops_360d"]
            if d_raw
            else {
                "add_stake": {"count": 0, "volume_iota": 0},
                "withdraw_stake": {"count": 0, "volume_iota": 0},
                "timelock_unlock": {"count": 0, "volume_iota": 0},
                "timelocked_staking_ops": {"count": 0, "volume_iota": 0},
            },
            "top_counterparties": d_raw["top_counterparties"] if d_raw else [],
            "recent_txs": d_raw["recent_txs"] if d_raw else [],
        }

        whales_out.append(
            {
                "id": str(w.get("id") or ""),
                "label": str(w.get("label") or ""),
                "category": w_cat,
                "address": w_addr,
                "iotascan_url": f"https://iotascan.com/mainnet/account/{w_addr}",
                "liquid_iota": liq,
                "staked_iota": stk,
                "timelocked_iota": tl,
                "total_iota": tot,
                "delta_30d_iota": s_info["delta_30d_iota"] if s_info is not None else None,
                "delta_180d_iota": s_info["delta_180d_iota"] if s_info is not None else None,
                "last_active_utc": s_info["last_active_utc"] if s_info is not None else None,
                "note": str(w.get("note") or ""),
                "dossier": dossier_obj,
            }
        )

    whales_out.sort(key=lambda item: item["total_iota"], reverse=True)
    whale_tot_combined = round(whale_tot_liq + whale_tot_stk + whale_tot_tl, 4)
    genesis_whales_section = {
        "summary": {
            "wallet_count": len(whales_out),
            "total_liquid_iota": round(whale_tot_liq, 4),
            "total_staked_iota": round(whale_tot_stk, 4),
            "total_timelocked_iota": round(whale_tot_tl, 4),
            "total_combined_iota": whale_tot_combined,
            "total_combined_usd": round(whale_tot_combined * ref_price_usd, 2)
            if ref_price_usd is not None
            else None,
            "pct_of_total_supply": round((whale_tot_combined / total_supply_for_whales) * 100.0, 4)
            if total_supply_for_whales > 0
            else 0.0,
            "count_by_category": dict(whale_cat_counts),
            "iota_by_category": {k: round(v, 4) for k, v in whale_cat_iota.items()},
        },
        "wallets": whales_out,
    }

    # --- Registry & Ecosystem Directory Summary ---
    all_entities = entities_doc.get("entities", [])
    reg_status_counts = Counter(e.get("status") for e in all_entities)
    reg_group_counts = Counter(e.get("entity_group") for e in all_entities)
    registry_summary = {
        "total_entities": len(all_entities),
        "verified_live_entities": reg_status_counts.get("verified_live", 0),
        "verified_live_pilot_entities": reg_status_counts.get("verified_live_pilot", 0),
        "verified_live_shared_rail_entities": reg_status_counts.get(
            "verified_live_shared_rail", 0
        ),
        "shared_rail_entities": reg_status_counts.get("verified_live_shared_rail", 0)
        + reg_status_counts.get("shared_rail_live", 0)
        + reg_status_counts.get("shared_rail_ecosystem", 0),
        "watchlist_entities": reg_status_counts.get("watchlist_pre_mainnet", 0)
        + reg_status_counts.get("watchlist_pilot", 0),
        "entity_group_counts": dict(reg_group_counts),
        "indexed_package_addresses": len(pkg_index),
        "deployer_tracked_entities": [
            e["id"]
            for e in all_entities
            if e.get("tracking_mode") == "by_deployer" or bool(e.get("watch_deployers"))
        ],
        "shared_rail_attributed_entities": [
            e["id"]
            for e in all_entities
            if (e.get("shared_rail_packages") or [])
            and ((e.get("shared_rail_senders") or []) or (e.get("shared_rail_sponsors") or []))
        ],
    }

    salus_dynamic_count = (
        ((sentio_data.get("salus_batch_publishes") or {}).get("dynamic_packages_tracked"))
        if isinstance(sentio_data, dict) and sentio_data.get("status") == "ok"
        else None
    )
    entity_directory = build_entity_directory(
        all_entities,
        salus_dynamic_count=salus_dynamic_count,
        dynamic_pkg_counts=dynamic_pkg_counts,
        jumbo_anchor_telemetry=jumbo_anchor_telemetry,
    )

    if ptb_summary is not None:
        ptb_summary["registry_summary"] = registry_summary

    complete_cutoff_day = (
        (sentio_data.get("source") or {}).get("last_complete_utc_day")
        if isinstance(sentio_data, dict)
        else None
    )

    # --- Attach Historical Validator Deltas & Trajectories (Module 1) ---
    staking_sd = rpc_data["staking_and_decentralization"] if rpc_data else None
    staking_section: dict[str, Any] | None = None
    if staking_sd is not None:
        if val_history is not None:
            by_val_hist = val_history.get("by_validator") or {}
            for vrow in staking_sd.get("validators") or []:
                vh = by_val_hist.get(normalize_addr(vrow.get("address"))) or {}
                vrow["delta_7d_iota"] = vh.get("delta_7d_iota")
                vrow["delta_30d_iota"] = vh.get("delta_30d_iota")
                vrow["delta_90d_iota"] = vh.get("delta_90d_iota")
            for vrow in staking_sd.get("top_10_validators") or []:
                vh = by_val_hist.get(normalize_addr(vrow.get("address"))) or {}
                vrow["delta_7d_iota"] = vh.get("delta_7d_iota")
                vrow["delta_30d_iota"] = vh.get("delta_30d_iota")
                vrow["delta_90d_iota"] = vh.get("delta_90d_iota")
            staking_sd["validator_history"] = val_history
        staking_section = {
            "validators": staking_sd.get("validators") or [],
            "validator_history": val_history,
        }

    # --- Wave 3 Phase B Enrichments (Network Adoption, Gasless UX, DeFi Deep-Dive, Validator Decentralization) ---
    validator_decentralization_history = _build_validator_decentralization_history(
        val_history=val_history,
        staking_sd=staking_sd,
        current_epoch=rpc_data["current_epoch"] if rpc_data else None,
        partial_today_utc_str=partial_today_utc_str,
    )
    known_addr_labels_w3 = _build_known_address_labels(
        cex_doc, genesis_whales_doc, active_validators_live
    )
    network_adoption, gas_sponsorship, defi_deep_dive, w3_patches = _build_wave3_sections(
        wave3_raw=wave3_raw,
        sentio_data=sentio_data,
        rpc_data=rpc_data,
        defi_direct_rpc=defi_direct_rpc,
        pools_finance_nodes=pools_finance_nodes,
        llama_data=llama_data,
        ref_price_usd=ref_price_usd,
        btc_ref_price_usd=btc_ref_price_usd,
        last_complete_day_utc_str=last_complete_day_utc_str,
        partial_today_utc_str=partial_today_utc_str,
        known_addr_labels_ref=known_addr_labels_w3,
    )

    # --- Wave 4 Phase B Enrichments (v1.5.0: All 9 Verified Datasets) ---
    ecosystem_iota_names, cold_rotations_obj = _build_wave4_enrichments(
        wave4_raw=wave4_raw,
        sentio_data=sentio_data,
        rpc_data=rpc_data,
        defi_direct_rpc=defi_direct_rpc,
        pools_finance_nodes=pools_finance_nodes,
        binance_klines=binance_iota_klines,
        price_source_label=iota_price_source_label,
        iota_names_rpc=iota_names_rpc,
        rm_rpc_markets=rm_rpc_markets,
        entities_doc=entities_doc,
        cex_doc=cex_doc,
        genesis_whales_doc=genesis_whales_doc,
        genesis_whales_section=genesis_whales_section,
        network_adoption=network_adoption,
        gas_sponsorship=gas_sponsorship,
        defi_deep_dive=defi_deep_dive,
        ref_price_usd=ref_price_usd,
        btc_ref_price_usd=btc_ref_price_usd,
        last_complete_day_utc_str=last_complete_day_utc_str,
        partial_today_utc_str=partial_today_utc_str,
        known_addr_labels_ref=known_addr_labels_w3,
    )

    # Backward-compatible enrichment of existing defi_and_bridges sub-objects
    if defi_section:
        drp = defi_section.get("direct_rpc_protocols") or {}
        if isinstance(drp.get("swirl"), dict) and w3_patches.get("swirl_patch"):
            drp["swirl"].update(w3_patches["swirl_patch"])
        if isinstance(drp.get("tokenlabs"), dict) and w3_patches.get("tokenlabs_patch"):
            drp["tokenlabs"].update(w3_patches["tokenlabs_patch"])
        if isinstance(drp.get("virtue"), dict) and w3_patches.get("virtue_patch"):
            drp["virtue"].update(w3_patches["virtue_patch"])
        if w3_patches.get("echo_ibtc"):
            drp["echo_ibtc"] = w3_patches["echo_ibtc"]
        if defi_deep_dive and ((defi_deep_dive.get("lst_staking_analytics") or {}).get("idunn_staking")):
            drp["idunn_staking"] = defi_deep_dive["lst_staking_analytics"]["idunn_staking"]
        pfa = defi_section.get("pools_finance_rpc_audit")
        if isinstance(pfa, dict) and w3_patches.get("pools_finance_patch"):
            pfa.update(w3_patches["pools_finance_patch"])

    ecosystem_directory_out: dict[str, Any] = {"registry_summary": registry_summary}
    if ecosystem_iota_names:
        ecosystem_directory_out["iota_names_stats"] = ecosystem_iota_names
    elif w3_patches.get("iota_names_stats"):
        ecosystem_directory_out["iota_names_stats"] = w3_patches["iota_names_stats"]

    # --- Wave 9 Live Zero-SU Collectors (DeFi Risk, Real-World, Validator Yield Forensics, Macro Guardrails) ---
    defi_live_telemetry = timed_call(
        source_status,
        "defi_risk_live_rpc",
        lambda: _import_collector("defi_risk_live").collect_defi_risk_live(
            iota_price_usd=float(ref_price_usd or 0.023064),
            btc_price_usd=float(btc_ref_price_usd) if btc_ref_price_usd else None,
        ),
    )
    realworld_live_raw = timed_call(
        source_status,
        "realworld_live_rpc",
        lambda: _import_collector("realworld_live").collect_realworld_live(),
    )

    def _collect_tokenlabs_combined() -> dict[str, Any]:
        tll_mod = _import_collector("tokenlabs_live")
        virtue_viota_col = None
        total_lst_iota = None
        if isinstance(defi_live_telemetry, dict):
            vm_c = ((defi_live_telemetry.get("virtue_money") or {}).get("collateral_pools")) or []
            for cp in vm_c:
                if str(cp.get("symbol") or "").lower() == "viota":
                    virtue_viota_col = cp.get("collateral_amount")
            ls_map = defi_live_telemetry.get("liquid_staking") or {}
            ls_sum = sum(
                float((ls_map.get(k) or {}).get("total_staked_iota") or 0.0)
                for k in ("tokenlabs", "swirl", "idunn")
            )
            if ls_sum > 0:
                total_lst_iota = ls_sum
        payload = tll_mod.collect_tokenlabs_live(
            iota_price_usd=float(ref_price_usd) if ref_price_usd else None,
            walk_active_stakers=True,
            virtue_viota_collateral=virtue_viota_col,
            total_lst_ecosystem_iota=total_lst_iota,
        )
        if isinstance(wave9_deep_sentio, dict) and wave9_deep_sentio.get("tokenlabs_rollup"):
            payload = tll_mod.merge_sentio_tokenlabs_rollup(payload, wave9_deep_sentio["tokenlabs_rollup"])
        return payload

    tokenlabs_live = timed_call(
        source_status,
        "tokenlabs_live_rpc",
        _collect_tokenlabs_combined,
    )

    val_comm_history = (
        val_history.pop("_commission_history", None)
        if isinstance(val_history, dict)
        else None
    )
    net_inf_assumption = float(
        ((deflation_windows.get("30d") or deflation_check or {}).get("net_annualized_inflation_pct"))
        or 5.51
    )
    validator_yield_forensics = timed_call(
        source_status,
        "validator_yield_forensics",
        lambda: _import_collector("macro_validators_live").build_validator_yield_forensics(
            current_epoch_id=(rpc_data["current_epoch"]["epoch_id"] if rpc_data else None),
            live_validators=(staking_sd.get("validators") if isinstance(staking_sd, dict) else None),
            annual_net_inflation_pct=net_inf_assumption,
            commission_history=val_comm_history,
            fetch_commission_history=(val_comm_history is None),
        ),
    )
    macro_guardrails = timed_call(
        source_status,
        "macro_guardrails",
        lambda: _import_collector("macro_validators_live").build_macro_guardrails(
            spot_price_usd=ref_price_usd,
            detailed_epochs_all=(gql_epochs.get("_detailed_epochs_all") if isinstance(gql_epochs, dict) else None),
            gas_sponsorship=gas_sponsorship,
            storage_growth_by_entity=(
                (wave9_deep_sentio or {}).get("storage_growth_by_entity")
                if isinstance(wave9_deep_sentio, dict)
                else None
            ),
        ),
    )
    if isinstance(macro_guardrails, dict) and isinstance(iota_price_waterfall, dict):
        macro_guardrails["price_history_waterfall_meta"] = {
            k: v for k, v in iota_price_waterfall.items() if k != "daily_closes"
        }

    virtue_risk_live: dict[str, Any] | None = None
    if isinstance(defi_live_telemetry, dict) or (isinstance(wave9_deep_sentio, dict) and wave9_deep_sentio.get("virtue_history")):
        virtue_risk_live = {
            "live_book": (defi_live_telemetry.get("virtue_money") if isinstance(defi_live_telemetry, dict) else None),
            "history": (wave9_deep_sentio.get("virtue_history") if isinstance(wave9_deep_sentio, dict) else None),
        }

    realworld_live_telemetry: dict[str, Any] | None = None
    if isinstance(realworld_live_raw, dict):
        realworld_live_telemetry = dict(realworld_live_raw)
        if isinstance(wave9_deep_sentio, dict):
            if wave9_deep_sentio.get("turingcerts_issuers"):
                realworld_live_telemetry["turingcerts_issuers_30d_sentio"] = wave9_deep_sentio["turingcerts_issuers"]
            if wave9_deep_sentio.get("turingcerts_monthly_20m"):
                realworld_live_telemetry["turingcerts_monthly_20m"] = wave9_deep_sentio["turingcerts_monthly_20m"]
        # Attach burned v2 test parcel from salus_trades so all_parcels covers 100% of all 33 all-time parcels
        salus_block = realworld_live_telemetry.get("salus_v2_live")
        if isinstance(salus_block, dict) and isinstance(salus_block.get("data"), dict) and isinstance(salus_trades_data, dict):
            salus_d = salus_block["data"]
            existing_ids = {str(p.get("object_id") or "") for p in (salus_d.get("all_parcels") or [])}
            burned_v2 = [
                {
                    "version": "v2",
                    "status": str(t.get("status") or "burned"),
                    "object_id": t.get("object_id"),
                    "dwr_uuid": t.get("dwr_uuid"),
                    "ref_code": t.get("dwr_uuid") or str(t.get("object_id") or "")[:12],
                    "material": t.get("material") or "Metal",
                    "form_type": t.get("form_type") or "Concentrate",
                    "weight_kg": None,
                    "date_created_utc": t.get("date_created_utc") or t.get("minted_at_utc"),
                    "document_digest_sri": t.get("document_digest_sri"),
                    "issuer_identity": t.get("issuer_identity"),
                    "owner_identity": t.get("current_owner_identity"),
                    "custody_stage": "Burned (v2 Test)",
                    "financing_accepted": False,
                    "fhc_numbers": [],
                    "dwr_url": t.get("dwr_url"),
                    "explorer_object_url": t.get("explorer_object_url"),
                    "operational_timeline": ((t.get("dwr_page") or {}).get("operational_timeline") or []),
                }
                for t in (salus_trades_data.get("v2_trades") or [])
                if str(t.get("object_id") or "") not in existing_ids
            ]
            if burned_v2:
                salus_d["all_parcels"] = list(salus_d.get("all_parcels") or []) + burned_v2
                salus_d["all_parcels"].sort(
                    key=lambda p: (1 if p.get("version") == "v2" else 0, str(p.get("date_created_utc") or "")),
                    reverse=True,
                )
    elif isinstance(wave9_deep_sentio, dict):
        realworld_live_telemetry = {}
        if wave9_deep_sentio.get("turingcerts_issuers"):
            realworld_live_telemetry["turingcerts_issuers_30d_sentio"] = wave9_deep_sentio["turingcerts_issuers"]
        if wave9_deep_sentio.get("turingcerts_monthly_20m"):
            realworld_live_telemetry["turingcerts_monthly_20m"] = wave9_deep_sentio["turingcerts_monthly_20m"]

    human_activity_out = (
        wave9_deep_sentio.get("human_activity")
        if isinstance(wave9_deep_sentio, dict)
        else None
    )

    snapshot_out: dict[str, Any] = {
        "meta": {
            "schema_version": "1.5.0",
            "generated_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "network": "iota-mainnet",
            "unit_invariant": "IOTA",
            "complete_utc_day_cutoff": complete_cutoff_day,
            "generator": "pipeline/fetch_snapshot.py",
            "source_status": source_status,
        },
        "network_and_monetary": {
            "current_epoch": rpc_data["current_epoch"] if rpc_data else None,
            "supply": rpc_data["supply"] if rpc_data else None,
            "storage_fund": storage_fund_section if rpc_data else None,
            "storage_fund_history": storage_fund_history,
            "completed_epochs_7d": gql_epochs["completed_epochs_7d"] if gql_epochs else [],
            "recent_epochs": gql_epochs["recent_epochs"] if gql_epochs else [],
            "epoch_history_all": gql_epochs["epoch_history_all"] if gql_epochs else [],
            "deflation_reality_check": deflation_check,
            "deflation_windows": deflation_windows,
            "graphql_retention": gql_epochs["graphql_retention"] if gql_epochs else None,
        },
        "staking_and_decentralization": staking_sd,
        "staking": staking_section,
        "signal_vs_noise": {
            "unfiltered_sample_250": unfiltered_summary,
            "ptb_attribution_sample_250": ptb_summary,
        },
        "defi_and_bridges": defi_section,
        "market_and_derivatives": {
            "spot_reference_price_usd": ref_price_usd,
            "venues": venues,
            "aggregates": {
                "total_tracked_perp_oi_iota": round(total_oi_iota, 2),
                "total_tracked_perp_oi_usd": round(total_oi_usd, 2),
                "total_tracked_spot_volume_24h_usd": round(total_spot_vol_usd, 2),
                "total_tracked_perp_volume_24h_usd": round(total_perp_vol_usd, 2),
                "oi_weighted_funding_rate_8h_pct": round_or_none(oi_weighted_funding, 6),
            },
        },
        "exchange_custody": {
            "disclosure": (
                f"Named Verified Exchanges: {verified_exch_count} active venues (KuCoin, Gate.io) + "
                f"{partial_legacy_exch_count} partial legacy residual (Bitfinex; {verified_wallet_count} wallets total) "
                f"holding {round(total_named_cex_iota, 2):,.2f} IOTA ({named_coverage_pct}% of circulating). "
                f"Separately, {len(clusters_out)} Unattributed On-Chain Exchange Clusters (U1–U5, {cluster_wallet_count} wallets, "
                f"zero guessed exchange names) hold {round(total_clusters_iota, 2):,.2f} IOTA ({clusters_coverage_pct}% of circulating). "
                f"Combined tracked liquid custody: {round(combined_all_tracked_iota, 2):,.2f} IOTA ({combined_coverage_pct}% of circulating). "
                f"{pending_exch_count} named venues (Binance, OKX, Upbit, MEXC, Bybit, Bitvavo, Bithumb) are seed_pending; "
                "validator staking pools (incl. Binance validator 0x6dc06b...) and wrapped BEP-20 BSC balances are strictly excluded."
            ),
            "verified_exchange_count": verified_exch_count,
            "partial_legacy_exchange_count": partial_legacy_exch_count,
            "seed_pending_exchange_count": pending_exch_count,
            "verified_wallet_count": verified_wallet_count,
            "total_tracked_liquid_iota": round(total_named_cex_iota, 4),
            "total_tracked_liquid_usd": round(total_named_cex_iota * ref_price_usd, 2)
            if ref_price_usd is not None
            else None,
            "tracked_coverage_of_circulating_pct": named_coverage_pct,
            "exchanges": exchanges_out,
            "named_exchanges": {
                "verified_exchange_count": verified_exch_count,
                "partial_legacy_exchange_count": partial_legacy_exch_count,
                "seed_pending_exchange_count": pending_exch_count,
                "wallet_count": verified_wallet_count,
                "total_liquid_iota": round(total_named_cex_iota, 4),
                "total_liquid_usd": round(total_named_cex_iota * ref_price_usd, 2)
                if ref_price_usd is not None
                else None,
                "pct_of_circulating": named_coverage_pct,
                "venues": exchanges_out,
            },
            "unattributed_clusters": {
                "cluster_count": len(clusters_out),
                "wallet_count": cluster_wallet_count,
                "total_liquid_iota": round(total_clusters_iota, 4),
                "total_liquid_usd": round(total_clusters_iota * ref_price_usd, 2)
                if ref_price_usd is not None
                else None,
                "pct_of_circulating": clusters_coverage_pct,
                "attribution_disclaimer": (
                    "Cryptographically-linked hot<->cold exchange-like infrastructures discovered on-chain. "
                    "Zero exchange names are guessed or assigned without verified public proof or deposit/withdrawal seed attribution."
                ),
                "clusters": clusters_out,
            },
            "combined_all_tracked_iota": round(combined_all_tracked_iota, 4),
            "combined_all_tracked_usd": round(combined_all_tracked_iota * ref_price_usd, 2)
            if ref_price_usd is not None
            else None,
            "combined_pct_of_circulating": combined_coverage_pct,
            "combined_wallet_count": verified_wallet_count + cluster_wallet_count,
            "cold_rotation_detector": cold_rotations_obj,
        },
        "genesis_whales": genesis_whales_section,
        "entity_directory": entity_directory,
        "ecosystem_directory": ecosystem_directory_out,
        "ecosystem_iota_names": ecosystem_iota_names,
        "network_adoption": network_adoption,
        "gas_sponsorship": gas_sponsorship,
        "defi_deep_dive": defi_deep_dive,
        "validator_decentralization_history": validator_decentralization_history,
        "validator_yield_forensics": validator_yield_forensics,
        "macro_guardrails": macro_guardrails,
        "human_activity": human_activity_out,
        "virtue_risk_live": virtue_risk_live,
        "defi_live_telemetry": defi_live_telemetry,
        "tokenlabs_live": tokenlabs_live,
        "realworld_live_telemetry": realworld_live_telemetry,
        "salus_trades": salus_trades_data,
        "sentio_historical": sentio_data,
    }
    try:
        from alerts_feed import build_site_alerts
    except ImportError:
        from pipeline.alerts_feed import build_site_alerts
    snapshot_out["site_alerts"] = build_site_alerts(
        snapshot_out, generated_at_utc=snapshot_out["meta"]["generated_at_utc"]
    )
    return snapshot_out


def sync_web_snapshot(serialized: str) -> list[Path]:
    """Mirror verified snapshot JSON and JS bundle into web/data/ when web/ exists."""
    if not WEB_DIR.is_dir():
        return []
    WEB_SNAPSHOT_JSON_PATH.parent.mkdir(parents=True, exist_ok=True)
    WEB_SNAPSHOT_JSON_PATH.write_text(serialized, encoding="utf-8")
    WEB_SNAPSHOT_JS_PATH.write_text(
        f"window.__IOTA_SNAPSHOT__ = {serialized.rstrip()};\n",
        encoding="utf-8",
    )
    return [WEB_SNAPSHOT_JSON_PATH, WEB_SNAPSHOT_JS_PATH]


def rebuild_alerts_only() -> int:
    """Fast 0-SU path: rebuild `snapshot.site_alerts` and `web/feeds/alerts.{xml,json}` from existing `data/snapshot.json`."""
    t0 = time.perf_counter()
    if not OUTPUT_PATH.is_file():
        raise FileNotFoundError(f"Cannot rebuild alerts: missing {OUTPUT_PATH}")
    load_dotenv_silent()
    api_key = os.environ.get("SENTIO_API_KEY", "").strip()

    snapshot = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
    now_utc = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    try:
        from alerts_feed import build_site_alerts, write_site_alert_feeds
    except ImportError:
        from pipeline.alerts_feed import build_site_alerts, write_site_alert_feeds

    site_alerts = build_site_alerts(snapshot, generated_at_utc=now_utc)
    snapshot["site_alerts"] = site_alerts

    serialized = json.dumps(snapshot, separators=(",", ":"), allow_nan=False) + "\n"
    if api_key and api_key in serialized:
        raise RuntimeError("SECURITY ABORT: SENTIO_API_KEY detected in snapshot payload!")
    forbidden_hits = FORBIDDEN_UNIT_RE.findall(serialized)
    if forbidden_hits:
        raise RuntimeError(
            f"UNIT INVARIANT ABORT: Forbidden unit strings detected: {sorted(set(forbidden_hits))}"
        )

    OUTPUT_PATH.write_text(serialized, encoding="utf-8")
    synced_web_paths = sync_web_snapshot(serialized)
    feed_paths = (
        write_site_alert_feeds(site_alerts, WEB_FEEDS_DIR, generated_at_utc=now_utc)
        if WEB_DIR.is_dir()
        else []
    )
    elapsed_s = time.perf_counter() - t0
    cnt = site_alerts.get("counts") or {}
    print(
        f"Rebuilt site_alerts in {elapsed_s:.2f}s (0 Sentio SU): "
        f"{cnt.get('total', 0)} items {cnt.get('by_category', {})}"
    )
    print(f"Wrote {OUTPUT_PATH} ({OUTPUT_PATH.stat().st_size:,} bytes)")
    for wp in synced_web_paths:
        print(f"Synced {wp} ({wp.stat().st_size:,} bytes)")
    for fp in feed_paths:
        print(f"Synced {fp} ({fp.stat().st_size:,} bytes)")
    return 0


def main() -> int:
    if "--rebuild-alerts-only" in sys.argv[1:]:
        return rebuild_alerts_only()
    t_start_all = time.perf_counter()
    snapshot = build_snapshot()
    api_key = os.environ.get("SENTIO_API_KEY", "").strip()
    serialized = json.dumps(snapshot, separators=(",", ":"), allow_nan=False) + "\n"
    if api_key and api_key in serialized:
        raise RuntimeError("SECURITY ABORT: SENTIO_API_KEY detected in snapshot payload!")
    forbidden_hits = FORBIDDEN_UNIT_RE.findall(serialized)
    if forbidden_hits:
        raise RuntimeError(
            f"UNIT INVARIANT ABORT: Forbidden unit strings detected: {sorted(set(forbidden_hits))}"
        )

    # Verify complete-UTC-day invariant (no partial current UTC day in complete daily series)
    sh = snapshot.get("sentio_historical") or {}
    if sh.get("status") == "ok":
        partial_day = (sh.get("partial_today_utc") or {}).get("date_utc")
        if partial_day:
            if any(
                (r.get("d") or r.get("date_utc")) == partial_day
                for r in sh.get("daily_activity_all") or []
            ):
                raise RuntimeError(f"PARTIAL DAY LEAK in daily_activity_all: {partial_day}")
            if any(
                r.get("day_utc") == partial_day
                for r in (sh.get("signal_vs_noise_30d") or {}).get("daily") or []
            ):
                raise RuntimeError(f"PARTIAL DAY LEAK in signal_vs_noise_30d.daily: {partial_day}")
            if partial_day in (
                (sh.get("entity_attribution") or {}).get("daily_series_dates_utc") or []
            ):
                raise RuntimeError(f"PARTIAL DAY LEAK in entity daily_series_dates_utc: {partial_day}")
            cex_block = sh.get("cex_flows") or {}
            if any(
                (r.get("d") or r.get("day_utc")) == partial_day
                for r in cex_block.get("daily_cex_flows_all") or []
            ):
                raise RuntimeError(f"PARTIAL DAY LEAK in cex_flows.daily_cex_flows_all: {partial_day}")
            if any(r.get("day_utc") == partial_day for r in cex_block.get("daily_30d") or []):
                raise RuntimeError(f"PARTIAL DAY LEAK in cex_flows.daily_30d: {partial_day}")
            nm_block = snapshot.get("network_and_monetary") or {}
            if any(
                (r.get("d") or r.get("date_utc")) == partial_day
                for r in nm_block.get("storage_fund_history") or []
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in network_and_monetary.storage_fund_history: {partial_day}"
                )
            df_block = snapshot.get("defi_and_bridges") or {}
            if any(
                r.get("date_utc") == partial_day for r in df_block.get("historical_tvl") or []
            ):
                raise RuntimeError(f"PARTIAL DAY LEAK in defi_and_bridges.historical_tvl: {partial_day}")
            if any(
                r.get("d") == partial_day
                for r in df_block.get("real_markets_usdt0_history") or []
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in defi_and_bridges.real_markets_usdt0_history: {partial_day}"
                )
            if any(
                r.get("d") == partial_day for r in df_block.get("combined_tvl_history") or []
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in defi_and_bridges.combined_tvl_history: {partial_day}"
                )
            if partial_day in (sh.get("daily_framework_breakdown_180d") or {}):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in sentio_historical.daily_framework_breakdown_180d: {partial_day}"
                )
            rm_for = sh.get("real_markets_forensics") or {}
            if any(r.get("d") == partial_day for r in rm_for.get("daily_30d") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in real_markets_forensics.daily_30d: {partial_day}"
                )
            ww_blk = sh.get("whale_watcher") or {}
            if any(r.get("d") == partial_day for r in ww_blk.get("daily_90d") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in whale_watcher.daily_90d: {partial_day}"
                )
            if any(
                r.get("date_utc") == partial_day for r in ww_blk.get("top_20_movements_30d") or []
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in whale_watcher.top_20_movements_30d: {partial_day}"
                )
            stk_vh = (snapshot.get("staking") or {}).get("validator_history") or {}
            if any(r.get("d") == partial_day for r in stk_vh.get("epochs") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in staking.validator_history.epochs: {partial_day}"
                )
            for gw_w in (snapshot.get("genesis_whales") or {}).get("wallets") or []:
                dos = gw_w.get("dossier") or {}
                if any(r.get("d") == partial_day for r in dos.get("weekly_trajectory_360d") or []):
                    raise RuntimeError(
                        f"PARTIAL DAY LEAK in genesis_whales dossier trajectory ({gw_w.get('id')}): {partial_day}"
                    )
                if any(r.get("date_utc") == partial_day for r in dos.get("recent_txs") or []):
                    raise RuntimeError(
                        f"PARTIAL DAY LEAK in genesis_whales dossier recent_txs ({gw_w.get('id')}): {partial_day}"
                    )
            jb_tel = ((snapshot.get("entity_directory") or {}).get("jumbo-block") or {}).get(
                "anchor_telemetry"
            ) or {}
            if any(r.get("d") == partial_day for r in jb_tel.get("daily_prod_series") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in jumbo-block anchor_telemetry.daily_prod_series: {partial_day}"
                )
            na_blk = snapshot.get("network_adoption") or {}
            if any(
                r.get("d") == partial_day
                for r in ((na_blk.get("active_senders") or {}).get("daily_30d") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in network_adoption.active_senders.daily_30d: {partial_day}"
                )
            if any(
                r.get("d") == partial_day
                for r in ((na_blk.get("tx_economics") or {}).get("daily_30d") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in network_adoption.tx_economics.daily_30d: {partial_day}"
                )
            gs_blk = snapshot.get("gas_sponsorship") or {}
            if any(r.get("d") == partial_day for r in gs_blk.get("daily_30d") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in gas_sponsorship.daily_30d: {partial_day}"
                )
            dd_blk = snapshot.get("defi_deep_dive") or {}
            if any(
                r.get("d") == partial_day
                for r in ((dd_blk.get("usdt0_bridge") or {}).get("daily_series") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in defi_deep_dive.usdt0_bridge.daily_series: {partial_day}"
                )
            vdh_blk = snapshot.get("validator_decentralization_history") or {}
            if any(r.get("date_utc") == partial_day for r in vdh_blk.get("epochs") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in validator_decentralization_history.epochs: {partial_day}"
                )
            # Wave-4 partial-day leak guards
            if any(
                r.get("d") == partial_day
                for r in ((dd_blk.get("vusd_peg_history") or {}).get("daily_series") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in defi_deep_dive.vusd_peg_history.daily_series: {partial_day}"
                )
            if any(r.get("d") == partial_day for r in rm_for.get("all_time_daily_series") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in real_markets_forensics.all_time_daily_series: {partial_day}"
                )
            lst_rates = ((dd_blk.get("lst_staking_analytics") or {}).get("daily_exchange_rates") or {})
            for lst_k in ("swirl", "tokenlabs", "idunn", "baldur"):
                if any(r.get("d") == partial_day for r in lst_rates.get(lst_k) or []):
                    raise RuntimeError(
                        f"PARTIAL DAY LEAK in defi_deep_dive.lst_staking_analytics.daily_exchange_rates.{lst_k}: {partial_day}"
                    )
            # Wave-5 partial-day leak guards
            if any(
                r.get("d") == partial_day
                for r in ((na_blk.get("active_senders") or {}).get("daily_90d") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in network_adoption.active_senders.daily_90d: {partial_day}"
                )
            if partial_day in ((sh.get("framework_daily_stacked") or {}).get("dates_utc") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in sentio_historical.framework_daily_stacked.dates_utc: {partial_day}"
                )
            if partial_day in ((sh.get("daily_gas_stacked_180d") or {}).get("dates_utc") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in sentio_historical.daily_gas_stacked_180d.dates_utc: {partial_day}"
                )
            # Wave-8 partial-day leak guards
            if any(r.get("d") == partial_day for r in rm_for.get("daily_all") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in real_markets_forensics.daily_all: {partial_day}"
                )
            if any(r.get("d") == partial_day for r in ww_blk.get("daily_180d") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in whale_watcher.daily_180d: {partial_day}"
                )
            if any(
                r.get("d") == partial_day
                for r in ((na_blk.get("active_senders") or {}).get("daily_180d") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in network_adoption.active_senders.daily_180d: {partial_day}"
                )
            if any(
                r.get("d") == partial_day
                for r in ((na_blk.get("tx_economics") or {}).get("daily_180d") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in network_adoption.tx_economics.daily_180d: {partial_day}"
                )
            if any(r.get("d") == partial_day for r in gs_blk.get("daily_180d") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in gas_sponsorship.daily_180d: {partial_day}"
                )
            # Wave-9 partial-day leak guards
            ha_blk = snapshot.get("human_activity") or {}
            if any(r.get("d") == partial_day for r in ha_blk.get("daily_30d") or []):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in human_activity.daily_30d: {partial_day}"
                )
            vr_hist = ((snapshot.get("virtue_risk_live") or {}).get("history") or {})
            if any(
                r.get("d") == partial_day
                for r in ((vr_hist.get("stability_pool_earn") or {}).get("daily_series") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in virtue_risk_live.history.stability_pool_earn.daily_series: {partial_day}"
                )
            if any(
                r.get("d") == partial_day
                for r in ((vr_hist.get("historical_liquidations") or {}).get("daily_series") or [])
            ):
                raise RuntimeError(
                    f"PARTIAL DAY LEAK in virtue_risk_live.history.historical_liquidations.daily_series: {partial_day}"
                )
        # Verify zero double-counting across the 5 mutually exclusive daily buckets
        for r in sh.get("daily_activity_all") or []:
            bucket_sum = (
                int(r.get("sys") or 0)
                + int(r.get("hft") or 0)
                + int(r.get("rwp") or 0)
                + int(r.get("fw") or 0)
                + int(r.get("defi") or 0)
            )
            if bucket_sum != int(r.get("tot") or 0):
                raise RuntimeError(
                    f"DOUBLE-COUNTING ABORT on {r.get('d')}: buckets sum to {bucket_sum} != tot {r.get('tot')}"
                )
        # Verify exact partition of coverage_summary windows
        for cw_k, cw_v in ((sh.get("coverage_summary") or {}).get("windows") or {}).items():
            cov_sum = (
                int(cw_v.get("hft_fee_paying_tx") or 0)
                + int(cw_v.get("real_world_projects_tx") or 0)
                + int(cw_v.get("iota_frameworks_unattributed_tx") or 0)
                + int(cw_v.get("tracked_defi_bridge_tx") or 0)
                + int(cw_v.get("native_core_only_tx") or 0)
                + int(cw_v.get("unattributed_move_apps_tx") or 0)
            )
            if cov_sum != int(cw_v.get("fee_paying_ptb_tx") or 0):
                raise RuntimeError(
                    f"COVERAGE PARTITION ABORT on {cw_k}: sum={cov_sum} != fee_paying_ptb_tx={cw_v.get('fee_paying_ptb_tx')}"
                )

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(serialized, encoding="utf-8")
    synced_web_paths = sync_web_snapshot(serialized)

    # Generate €0/mo machine-readable Salus Trade Alert Feeds + Site-Wide Notification Feeds
    synced_feed_paths: list[Path] = []
    if WEB_DIR.is_dir() and isinstance(snapshot.get("salus_trades"), dict):
        try:
            from salus_trades import write_salus_alert_feeds
        except ImportError:
            from pipeline.salus_trades import write_salus_alert_feeds

        synced_feed_paths.extend(
            write_salus_alert_feeds(
                snapshot["salus_trades"],
                WEB_FEEDS_DIR,
                generated_at_utc=snapshot["meta"]["generated_at_utc"],
            )
        )
    if WEB_DIR.is_dir() and isinstance(snapshot.get("site_alerts"), dict):
        try:
            from alerts_feed import write_site_alert_feeds
        except ImportError:
            from pipeline.alerts_feed import write_site_alert_feeds

        synced_feed_paths.extend(
            write_site_alert_feeds(
                snapshot["site_alerts"],
                WEB_FEEDS_DIR,
                generated_at_utc=snapshot["meta"]["generated_at_utc"],
            )
        )

    # Compact run summary to stdout
    meta = snapshot["meta"]
    nm = snapshot["network_and_monetary"]
    sd = snapshot["staking_and_decentralization"]
    df = snapshot["defi_and_bridges"]
    mk = snapshot["market_and_derivatives"]
    cx = snapshot["exchange_custody"]
    sv = snapshot["signal_vs_noise"]

    elapsed_s = time.perf_counter() - t_start_all
    print(f"Wrote {OUTPUT_PATH} ({OUTPUT_PATH.stat().st_size:,} bytes) in {elapsed_s:.1f}s")
    for web_path in synced_web_paths:
        print(f"Synced {web_path} ({web_path.stat().st_size:,} bytes)")
    for feed_path in synced_feed_paths:
        print(f"Synced {feed_path} ({feed_path.stat().st_size:,} bytes)")
    print("Sources:", {k: v["status"] for k, v in meta["source_status"].items()})
    if nm.get("current_epoch"):
        ep_hist = nm.get("epoch_history_all") or []
        print(
            f"Epoch {nm['current_epoch']['epoch_id']} ({len(ep_hist)} completed epochs fetched: "
            f"E{ep_hist[0]['epoch']}..E{ep_hist[-1]['epoch']}) | "
            f"Supply {nm['supply']['total_supply_iota']:,.2f} IOTA | "
            f"Staked {nm['supply']['staking_ratio_of_total_pct']:.2f}% | "
            f"Storage Fund {nm['storage_fund']['total_locked_iota']:,.2f} IOTA"
            if ep_hist
            else f"Epoch {nm['current_epoch']['epoch_id']} | Supply {nm['supply']['total_supply_iota']:,.2f} IOTA"
        )
    if nm.get("deflation_reality_check"):
        drc = nm["deflation_reality_check"]
        d_all = (nm.get("deflation_windows") or {}).get("all") or {}
        print(
            f"Deflation Check (7ep / all): Burn/Issuance={drc['burn_to_issuance_pct']:.3f}% "
            f"(all={d_all.get('burn_to_issuance_pct', 0.0):.3f}%) | "
            f"Net Infl={drc['net_annualized_inflation_pct']:.2f}% | "
            f"Nom APY={drc['nominal_staking_apy_pct']:.2f}% | "
            f"Real Yield={drc['real_staking_yield_pct']:.2f}%"
        )
    if sd:
        print(
            f"Decentralization: {sd['active_validator_count']} validators | "
            f"Nakamoto VP={sd['nakamoto_voting_power']} | Stake={sd['nakamoto_stake']}"
        )
    if sv.get("unfiltered_sample_250"):
        u = sv["unfiltered_sample_250"]
        print(
            f"Signal/Noise (250 raw): {u['tier_shares_pct']} | "
            f"Sponsored PTB={u['gas_sponsored_ptb_pct']}% | "
            f"Organic Sponsored={u['organic_gas_sponsored_pct']}%"
        )
    if df:
        print(
            f"DeFi TVL: DefiLlama=${df['defillama_reported_chain_tvl_usd']:,.2f} "
            f"({len(df.get('historical_tvl') or [])} daily pts) | "
            f"Unindexed REAL=${df['unindexed_real_markets_vaults']['total_unindexed_usdt0_usd']:,.2f} | "
            f"Gap={df['defillama_tvl_gap_pct']:.2f}% | "
            f"USDT0=${df['stablecoins_onchain']['usdt0']['supply_usd']:,.2f} | "
            f"VUSD=${df['stablecoins_onchain']['vusd']['supply_usd']:,.2f}"
        )
    print(
        f"Market: Spot=${mk['spot_reference_price_usd']} | "
        f"Tracked OI={mk['aggregates']['total_tracked_perp_oi_iota']:,.0f} IOTA "
        f"(${mk['aggregates']['total_tracked_perp_oi_usd']:,.0f})"
    )
    cx_named = cx.get("named_exchanges") or {}
    cx_clusters = cx.get("unattributed_clusters") or {}
    print(
        f"CEX Custody — Named: {cx_named.get('total_liquid_iota', 0.0):,.2f} IOTA "
        f"({cx_named.get('pct_of_circulating', 0.0):.2f}% circ, {cx_named.get('wallet_count', 0)} wallets) | "
        f"Clusters U1-U5: {cx_clusters.get('total_liquid_iota', 0.0):,.2f} IOTA "
        f"({cx_clusters.get('pct_of_circulating', 0.0):.2f}% circ, {cx_clusters.get('wallet_count', 0)} wallets) | "
        f"Combined: {cx.get('combined_all_tracked_iota', 0.0):,.2f} IOTA "
        f"({cx.get('combined_pct_of_circulating', 0.0):.2f}% circ)"
    )
    if sh.get("status") == "ok":
        src = sh.get("source") or {}
        w30 = (sh.get("activity_windows") or {}).get("30d") or {}
        wall = (sh.get("activity_windows") or {}).get("all") or {}
        cf = sh.get("cex_flows") or {}
        n14 = ((cf.get("summary_14d") or {}).get("named_total") or {}).get("netflow_iota", 0.0)
        n180 = ((cf.get("summary_180d") or {}).get("named_total") or {}).get("netflow_iota", 0.0)
        c14 = ((cf.get("summary_14d") or {}).get("clusters_total") or {}).get("netflow_iota", 0.0)
        c180 = ((cf.get("summary_180d") or {}).get("clusters_total") or {}).get("netflow_iota", 0.0)
        salus = sh.get("salus_batch_publishes") or {}
        sf_hist = nm.get("storage_fund_history") or []
        rm_hist = df.get("real_markets_usdt0_history") or []
        comb_hist = df.get("combined_tvl_history") or []
        gw_sum = (snapshot.get("genesis_whales") or {}).get("summary") or {}
        radar = sh.get("trending_unlabeled_packages") or []
        ov_bk = sh.get("overview_bucket_breakdown") or {}
        print(
            f"Sentio SQL ({src.get('project_owner')}/{src.get('project_slug')}, {src.get('total_runtime_cost_su', 0):,} SU, "
            f"{len(sh.get('daily_activity_all') or [])} complete UTC days thru {src.get('last_complete_utc_day')}): "
            f"30d PTBs={w30.get('fee_paying_ptb_tx', 0):,} | "
            f"RW Projects={w30.get('real_world_projects_tx', 0):,} (all={wall.get('real_world_projects_tx', 0):,}) | "
            f"IOTA Frameworks={w30.get('iota_frameworks_tx', 0):,} (all={wall.get('iota_frameworks_tx', 0):,}) | "
            f"Named Net 14d={n14:+,.2f} / 180d={n180:+,.2f} | "
            f"Clusters Net 14d={c14:+,.2f} / 180d={c180:+,.2f} IOTA | "
            f"Salus Batches={salus.get('count_all_time', 0)} all-time"
        )
        rm_for = sh.get("real_markets_forensics") or {}
        ww_blk = sh.get("whale_watcher") or {}
        fee_blk = sh.get("fee_attribution") or {}
        stk_vh = (snapshot.get("staking") or {}).get("validator_history") or {}
        pf_aud = df.get("pools_finance_rpc_audit") or {}
        dr_prots = df.get("direct_rpc_protocols") or {}
        print(
            f"New Datasets — Storage Fund History: {len(sf_hist)} days "
            f"({sf_hist[0]['d'] if sf_hist else '-'}..{sf_hist[-1]['d'] if sf_hist else '-'}, "
            f"end={sf_hist[-1]['balance_iota'] if sf_hist else 0:,.2f} IOTA) | "
            f"REAL Markets USDT0 History: {len(rm_hist)} days "
            f"(peak=${df.get('unindexed_real_markets_vaults', {}).get('peak_balance_usd', 0):,.2f}, "
            f"diff=${df.get('unindexed_real_markets_vaults', {}).get('reconciliation_diff_usd', 0):.2f}) | "
            f"Combined TVL History: {len(comb_hist)} days | "
            f"Genesis Whales: {gw_sum.get('total_combined_iota', 0):,.2f} IOTA "
            f"({gw_sum.get('pct_of_total_supply', 0):.2f}% supply, {gw_sum.get('wallet_count', 0)} wallets w/ 360d dossiers) | "
            f"Radar: {len(radar)} pkgs | Overview Breakdown: {len(ov_bk)} windows"
        )
        print(
            f"Institutional Analytics — "
            f"Validator Hist: {len(stk_vh.get('epochs') or [])} eps ({len(stk_vh.get('by_validator') or {})} vals) | "
            f"REAL Forensics 30d: {rm_for.get('total_ptbs', 0):,} PTBs ({rm_for.get('human_trader_wallets_30d', 0)} human wallets, {rm_for.get('bot_tx_share_pct', 0):.3f}% bot) | "
            f"Whale Watcher: 30d={ww_blk.get('verdict_30d')} ({ww_blk.get('whale_to_cex_net_30d_iota', 0):+,.0f}), "
            f"90d={ww_blk.get('verdict_90d')} ({ww_blk.get('whale_to_cex_net_90d_iota', 0):+,.0f}), "
            f"Cohorts={(ww_blk.get('holder_cohorts') or {}).get('total_funded_wallets_now', 0):,} wallets | "
            f"Fee Attr: {len(fee_blk.get('by_project') or [])} projs / {len(fee_blk.get('by_package') or [])} pkgs | "
            f"Direct-RPC DeFi: Swirl=${(dr_prots.get('swirl') or {}).get('tvl_usd', 0):,.0f}, "
            f"TokenLabs=${(dr_prots.get('tokenlabs') or {}).get('tvl_usd', 0):,.0f}, "
            f"Virtue=${(dr_prots.get('virtue') or {}).get('tvl_usd', 0):,.0f}, "
            f"PoolsAudit={pf_aud.get('total_pools', 0)} pools (omitted=${pf_aud.get('omitted_major_pools_usd', 0):,.0f}, VUSD=${pf_aud.get('vusd_amm_spot_price_usd', 0)})"
        )
        rw_list = (sh.get("entity_attribution") or {}).get("real_world_projects") or []
        rw_by_id = {e["id"]: e for e in rw_list}
        tf_e = rw_by_id.get("iota-trade-finance") or {}
        tw_e = rw_by_id.get("twin-immutable-proof") or {}
        sa_e = rw_by_id.get("salus-platform") or {}
        jb_e = rw_by_id.get("jumbo-block") or {}
        jb_t = jb_e.get("anchor_telemetry") or {}
        cov30 = ((sh.get("coverage_summary") or {}).get("windows") or {}).get("30d") or {}
        print(
            f"Real-World Upgrades — Trade Finance: {tf_e.get('tx_all', 0):,} TX (30d={tf_e.get('tx_30d', 0):,}) | "
            f"TWIN: {tw_e.get('tx_all', 0):,} TX (ded={tw_e.get('dedicated_tx_all', 0):,}, sr={tw_e.get('shared_rail_tx_all', 0):,}) | "
            f"Salus v1+v2: {sa_e.get('tx_all', 0):,} TX (30d={sa_e.get('tx_30d', 0):,}) | "
            f"Jumbo Block: {jb_e.get('tx_all', 0):,} TX, prod_anchors={jb_t.get('prod_anchors_complete', 0):,}, "
            f"records={jb_t.get('anchored_records_total', 0):,} (prod={jb_t.get('anchored_records_prod', 0):,}), "
            f"uptime={jb_t.get('uptime_pct', 0)}% ({jb_t.get('complete_days_meeting_cadence', 0)}/{jb_t.get('complete_days_total', 0)}d), "
            f"plants={jb_t.get('active_verified_plants', 0)} verified / {jb_t.get('active_abi_unverified_plants', 0)} unverified, "
            f"fp_excl={(jb_t.get('discovery') or {}).get('false_positives_excluded', 0)} | "
            f"Coverage 30d: {cov30.get('fee_paying_explained_pct', 0)}% fee-paying / {cov30.get('non_hft_explained_pct', 0)}% non-HFT explained"
        )
        na = snapshot.get("network_adoption") or {}
        gs = snapshot.get("gas_sponsorship") or {}
        dd = snapshot.get("defi_deep_dive") or {}
        vdh = snapshot.get("validator_decentralization_history") or {}
        na_as = na.get("active_senders") or {}
        na_tx = (na.get("tx_economics") or {}).get("window_30d") or {}
        gs_30 = gs.get("summary_30d") or {}
        dd_oft = ((dd.get("usdt0_bridge") or {}).get("windows") or {}).get("all") or {}
        dd_pf = dd.get("pools_finance") or {}
        dd_nm = ((dd.get("emerging_ecosystem") or {}).get("iota_names") or {})
        vdh_lv = vdh.get("live_epoch_summary") or {}
        print(
            f"Wave 3 Enrichment — Active Senders 30d: {na_as.get('active_30d_all', 0):,} "
            f"(excl TC={na_as.get('active_30d_excl_turingcerts', 0):,}, TC new share={na_as.get('turingcerts_new_sender_share_30d_pct', 0)}%) | "
            f"Move Publishes: {(na.get('move_deployments') or {}).get('total_publish_txs_all_time', 0):,} | "
            f"30d Success={na_tx.get('ptb_success_rate_pct', 0)}%, Gasless={gs_30.get('gasless_ptb_pct', 0)}%, "
            f"Peak PTB TPS={na_tx.get('peak_daily_ptb_tps', 0)} | "
            f"USDT0 Bridge Net=${dd_oft.get('net_usd', 0):+,.2f} | "
            f"Pools 14 MTM=${dd_pf.get('mtm_tvl_usd', 0):,.2f} / 30d Vol=${(dd_pf.get('swap_volume_30d') or {}).get('total_volume_usd_30d', 0):,.2f} | "
            f".iota Active={dd_nm.get('active_names', 0)} | "
            f"Decentr Hist={vdh.get('epochs_count', 0)} eps (live Nakamoto Stake={vdh_lv.get('nakamoto_stake')}/VP={vdh_lv.get('nakamoto_vp')})"
        )
        w4_in = snapshot.get("ecosystem_iota_names") or {}
        w4_vp = dd.get("vusd_peg_history") or {}
        w4_lst = dd.get("lst_staking_analytics") or {}
        w4_idunn = w4_lst.get("idunn_staking") or {}
        w4_rot = (cf.get("cold_rotations") or {})
        print(
            f"Wave 4 Enrichment (v1.5.0) — REAL Markets All-Time: {rm_for.get('total_fills_all_time', 0):,} fills / "
            f"${rm_for.get('total_notional_usd_all_time', 0):,.2f} vol / {rm_for.get('primary_markets_count', 0)} mkts / "
            f"FeePot=${rm_for.get('live_feepot_usd', 0) or 0:,.2f} | "
            f"Pools All-Time=${dd_pf.get('total_volume_all_time_usd', 0):,.2f} ({dd_pf.get('total_swaps_all_time', 0):,} swaps) | "
            f"VUSD Peg: {w4_vp.get('active_days', 0)}d (pre=${w4_vp.get('pre_depeg_avg_usd')}, low=${w4_vp.get('trough_usd')}, now=${w4_vp.get('latest_usd')}) | "
            f"Idunn+Baldur={w4_idunn.get('combined_tvl_iota', 0):,.2f} IOTA | "
            f"Top15 Sponsors={gs.get('top15_coverage_pct', 0)}% | "
            f".iota={w4_in.get('active_total', 0):,} recs / {w4_in.get('primary_revenue_iota', 0):,.2f} IOTA rev | "
            f"Cold Rotations={w4_rot.get('total_legs', 0)} legs ({w4_rot.get('internal_share_pct', 0)}% internal)"
        )
        w5_org = ((na.get("active_senders") or {}).get("summary_organic") or {})
        w5_pk = ((na.get("active_senders") or {}).get("organic_peak_event") or {})
        w5_fw = sh.get("framework_daily_stacked") or {}
        print(
            f"Wave 5 Enrichment — LST Direct-RPC Total=${df.get('direct_rpc_lst_total_usd', 0) or 0:,.2f} "
            f"(Adj DeFi+LST=${df.get('adjusted_total_defi_incl_lst_usd', 0) or 0:,.2f}) | "
            f"90D Organic DAU: 7d_avg={w5_org.get('dau_7d_avg', 0)} vs prior30={w5_org.get('dau_prior_30d_avg', 0)} "
            f"({w5_org.get('dau_trend_pct', 0):+}%, ret30={w5_org.get('returning_share_30d_pct', 0)}%, MAU30={w5_org.get('mau_organic_30d', 0):,}) | "
            f"Peak30d={w5_pk.get('d', '-')} ({w5_pk.get('dau_organic', 0)} organic, top={w5_pk.get('top_driver_name', '-')}) | "
            f"FW Stacked={len(w5_fw.get('dates_utc') or [])}d ({len(w5_fw.get('peak_drivers') or [])} peak days) | "
            f"IDUNN/BALDUR flows={len(((w4_lst.get('daily_exchange_rates') or {}).get('idunn') or []))}d/{len(((w4_lst.get('daily_exchange_rates') or {}).get('baldur') or []))}d"
        )
        st_blk = snapshot.get("salus_trades") or {}
        st_sum = st_blk.get("summary") or {}
        if st_sum:
            print(
                f"Wave 6 Salus Ledger — v2 NFTs: {st_sum.get('v2_total_nfts', 0)} "
                f"(live={st_sum.get('v2_live_nfts', 0)}, burned={st_sum.get('v2_burned_nfts', 0)}, "
                f"financed={st_sum.get('v2_financed_count', 0)}, FHC={st_sum.get('v2_fhc_issued_count', 0)}, "
                f"TXs={st_sum.get('v2_total_txs', 0)}, comp={st_sum.get('v2_comp_gas_burned_iota', 0):.4f} IOTA) | "
                f"v1 Legacy: {st_sum.get('v1_legacy_live_nfts', 0)} live NFTs / {st_sum.get('v1_legacy_packages', 0)} pkgs | "
                f"DWR Enrichment={st_blk.get('dwr_enrichment_status', '-')} | Events={len(st_blk.get('events') or [])}"
            )
        sa_blk = snapshot.get("site_alerts") or {}
        sa_cnt = sa_blk.get("counts") or {}
        if sa_cnt:
            print(
                f"Site-Wide Alerts — {sa_cnt.get('total', 0)} items {sa_cnt.get('by_category', {})}"
            )
        rm_ws = rm_for.get("window_summaries") or {}
        print(
            f"Wave 8 Multi-Horizon — RM daily_all={len(rm_for.get('daily_all') or [])}d "
            f"(humans 30d/90d/all={(rm_ws.get('30d') or {}).get('human_trader_wallets', 0)}/"
            f"{(rm_ws.get('90d') or {}).get('human_trader_wallets', 0)}/"
            f"{(rm_ws.get('all') or {}).get('human_trader_wallets', 0)}) | "
            f"GasSpon daily_180d={len(gs.get('daily_180d') or [])}d | "
            f"TxEcon daily_180d={len((na.get('tx_economics') or {}).get('daily_180d') or [])}d | "
            f"ActiveSenders daily_180d={len((na.get('active_senders') or {}).get('daily_180d') or [])}d / "
            f"weekly_26w={len((na.get('active_senders') or {}).get('weekly_26w') or [])}w | "
            f"WhaleWatcher daily_180d={len(ww_blk.get('daily_180d') or [])}d"
        )
        ha_s = (snapshot.get("human_activity") or {}).get("summary_30d") or {}
        vf_s = snapshot.get("validator_yield_forensics") or {}
        mg_s = snapshot.get("macro_guardrails") or {}
        dl_h = (snapshot.get("defi_live_telemetry") or {}).get("health") or {}
        rw_m = (snapshot.get("realworld_live_telemetry") or {}).get("meta") or {}
        print(
            f"Wave 9 Live Upgrade — PriceWaterfall={((mg_s.get('price_history_waterfall_meta') or {}).get('provider', '-'))} "
            f"({((mg_s.get('price_history_waterfall_meta') or {}).get('days_count', 0))}d) | "
            f"Humans 30D={ha_s.get('combined_real_humans_30d', 0):,} (Core DAU={ha_s.get('avg_daily_core_humans', 0)}) | "
            f"DeFiLive={dl_h.get('sections_ok', 0)}/{dl_h.get('sections_total', 0)} | "
            f"RWLive={rw_m.get('collectors_ok', 0)}/{rw_m.get('collectors_total', 0)} | "
            f"VPCapped={vf_s.get('vp_capped_validator_count', 0)} / CommChanges={((vf_s.get('commission_change_history') or {}).get('total_changes_detected', 0))}"
        )
    else:
        print(f"Sentio SQL: {sh.get('status', 'unknown')}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
