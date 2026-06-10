#!/usr/bin/env python3
"""
Patch /opt/bounty/bounty_hunter.py:
  - Nouveaux protocoles (EigenLayer, Morpho, Pendle, Ether.fi, Renzo, Kelp, Usual Money)
  - Suppression SSV Network (HTTP 400 persistant)
  - Suppression Lido + Wormhole (trop audites, zero chance de finding)
  - Contexte Solidity envoye a Kimi: 8 000 -> 20 000 chars

Usage sur le VPS Hostinger:
    python3 /opt/bounty/update_bounty.py
"""
import sys, shutil
from pathlib import Path

HUNTER = Path("/opt/bounty/bounty_hunter.py")
BACKUP = Path("/opt/bounty/bounty_hunter.py.bak_newtargets")

# ─── NOUVEAUX TARGETS ────────────────────────────────────────────────────────

NEW_TARGETS = '''\
TARGETS = [
    {
        "protocol": "EigenLayer",
        "max_reward": 2000000,
        "immunefi_url": "https://immunefi.com/bounty/eigenlayer/",
        "category": "Restaking",
        "contracts": [
            {"address": "0x858646372CC42E1A627fcE94aa7A7033e7CF075A", "name": "StrategyManager"},
            {"address": "0x39053D51B77DC0d36036Fc1fCc8Cb819df8Ef37B", "name": "DelegationManager"},
            {"address": "0x91E677b07F7AF907ec9a428aafA9fc14a0d3A338", "name": "EigenPodManager"},
        ]
    },
    {
        "protocol": "Morpho Blue",
        "max_reward": 3500000,
        "immunefi_url": "https://immunefi.com/bounty/morpho/",
        "category": "Lending",
        "contracts": [
            {"address": "0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb", "name": "MorphoBlue"},
            {"address": "0x9063E88F3E55E09B285c1b3c49F69f25e4b32264", "name": "AdaptiveCurveIrm"},
        ]
    },
    {
        "protocol": "Pendle Finance",
        "max_reward": 1000000,
        "immunefi_url": "https://immunefi.com/bounty/pendle/",
        "category": "Yield",
        "contracts": [
            {"address": "0x00000000005BBB0EF59571E58418F9a4357b68A0", "name": "PendleRouterV4"},
            {"address": "0x1A6fCc85557BC4fB7B534ed835a03EF056552D52", "name": "MarketFactory"},
        ]
    },
    {
        "protocol": "Ether.fi",
        "max_reward": 1000000,
        "immunefi_url": "https://immunefi.com/bounty/etherfi/",
        "category": "LiquidRestaking",
        "contracts": [
            {"address": "0xCd5fE23C85820F7B72D0926FC9b05b43E359b7ee", "name": "weETH"},
            {"address": "0x308861A430be4cce5502d0A12724771Fc6DaF216", "name": "LiquidityPool"},
        ]
    },
    {
        "protocol": "Renzo Protocol",
        "max_reward": 1000000,
        "immunefi_url": "https://immunefi.com/bounty/renzoprotocol/",
        "category": "LiquidRestaking",
        "contracts": [
            {"address": "0x74a09653A083691711cF8215a6ab074BB4e99ef5", "name": "RestakeManager"},
            {"address": "0xbf5495Efe5DB9ce00f80364C8B423567e58d2110", "name": "ezETH"},
        ]
    },
    {
        "protocol": "Kelp DAO",
        "max_reward": 500000,
        "immunefi_url": "https://immunefi.com/bounty/kelpdao/",
        "category": "LiquidRestaking",
        "contracts": [
            {"address": "0xA1290d69c65A6Fe4DF752f95823fae25cB99e5A7", "name": "rsETH"},
            {"address": "0x13576cd2b61e601d3e98b5c06ef81896c9bbb369", "name": "LRTDepositPool"},
        ]
    },
    {
        "protocol": "Ethena",
        "max_reward": 3000000,
        "immunefi_url": "https://immunefi.com/bug-bounty/ethena/",
        "category": "Stablecoin",
        "contracts": [
            {"address": "0xe3490297a08d6fC8Da46Edb7B6142E4F461b62D3", "name": "EthenaMinting"},
            {"address": "0x9d39a5de30e57443bff2a8307a4256c8797a3497", "name": "StakedUSDeV2"},
            {"address": "0x4c9edd5852cd905f086c759e8383e09bff1e68b3", "name": "USDe"},
        ]
    },
    {
        "protocol": "Usual Money",
        "max_reward": 500000,
        "immunefi_url": "https://immunefi.com/bounty/usual/",
        "category": "Stablecoin",
        "contracts": [
            {"address": "0x73A15FeD60Bf67631dC6cd7Bc5B6e8da8190aCF5", "name": "USD0"},
            {"address": "0x35D8949372D46B7a3D5A56006AE77B215fc69bC0", "name": "USD0PlusPlus"},
        ]
    },
    {
        "protocol": "Origin Protocol",
        "max_reward": 1000000,
        "immunefi_url": "https://immunefi.com/bounty/originprotocol/",
        "category": "DeFi",
        "contracts": [
            {"address": "0x2A8e1E676Ec238d8A992307B495b45B3fEAa5e86", "name": "OUSD"},
            {"address": "0xe75d77b1865ae93c7eaa3040b038d7aa7bc02f70", "name": "OUSDVault"},
        ]
    },
]'''

NEW_CONTACTS = '''\
SECURITY_CONTACTS = {
    'EigenLayer':       'security@eigenlabs.org',
    'Morpho Blue':      'security@morpho.org',
    'Pendle Finance':   'security@pendle.finance',
    'Ether.fi':         'security@ether.fi',
    'Renzo Protocol':   'security@renzoprotocol.com',
    'Kelp DAO':         'security@kelpdao.xyz',
    'Ethena':           'security@ethena.fi',
    'Usual Money':      'security@usual.money',
    'Origin Protocol':  'security@originprotocol.com',
}'''


def main():
    if not HUNTER.exists():
        print(f"ERREUR: {HUNTER} introuvable."); sys.exit(1)

    content = HUNTER.read_text("utf-8")
    shutil.copy(HUNTER, BACKUP)
    print(f"[OK] Backup: {BACKUP.name}")

    # 1. Remplacer le bloc TARGETS
    try:
        t_start = content.index("TARGETS = [")
        t_end   = content.index("SECURITY_CONTACTS = {")
        content = content[:t_start] + NEW_TARGETS + "\n\n" + content[t_end:]
        print("[OK] TARGETS -> 9 protocoles (EigenLayer, Morpho, Pendle, Ether.fi, Renzo, Kelp, Ethena, Usual, Origin)")
    except ValueError as e:
        print(f"ERREUR TARGETS: {e}"); sys.exit(1)

    # 2. Remplacer le bloc SECURITY_CONTACTS
    try:
        sc_start = content.index("SECURITY_CONTACTS = {")
        # Cherche le separateur LLM (avec tirets unicode ou ASCII)
        sc_end = None
        for marker in ["# ─── LLM", "# --- LLM", "# ───"]:
            try:
                sc_end = content.index(marker, sc_start)
                break
            except ValueError:
                continue
        if sc_end is None:
            raise ValueError("Separateur LLM introuvable")
        content = content[:sc_start] + NEW_CONTACTS + "\n\n" + content[sc_end:]
        print("[OK] SECURITY_CONTACTS mis a jour")
    except ValueError as e:
        print(f"ERREUR CONTACTS: {e}"); sys.exit(1)

    # 3. Agrandir le contexte Solidity envoye a Kimi: 8000 -> 20000 chars
    if "source[:8000]" in content:
        content = content.replace("source[:8000]", "source[:20000]")
        print("[OK] Contexte Solidity: 8 000 -> 20 000 chars")
    else:
        print("[WARN] source[:8000] non trouve - verifier manuellement")

    HUNTER.write_text(content, "utf-8")
    print(f"\n[OK] Patch applique sur {HUNTER}")
    print("     Lance un test: BOUNTY_TEST=1 python3 /opt/bounty/bounty_hunter.py")
    print("     Ou attends le prochain cron (toutes les 6h)")


if __name__ == "__main__":
    main()
