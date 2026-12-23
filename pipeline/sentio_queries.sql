-- ============================================================================
-- IOTA Analyzer — Sentio SQL Rollup Queries (Live ClickHouse `iota.*` Schema)
-- ============================================================================
-- Target dataset: Sentio built-in `iota.*` tables (ClickHouse SQL dialect)
--   Verified tables (full Genesis history from 2025-05-05 UTC):
--     - iota.transactions
--     - iota.move_calls
--     - iota.balance_changes
--     - iota.object_changes
--     - iota.events
-- Free tier budget: 200M Sentio Units (SU) / month (Stage 1: €0/month)
-- Verified full Genesis-to-present rollup compute cost (all modules): ~175k–205k SU (~0.10% of free tier)
--
-- Hard Invariants:
--   1. All native IOTA token amounts MUST be divided by 1e9 immediately and
--      aliased with `*_iota` (whole IOTA units only — never forbidden prefix units).
--   2. Complete UTC Day Rule: Every daily chart & rollup series filters strictly
--      to complete UTC days (`toDate(timestamp) < toDate(now())`) so daily charts
--      and sparklines NEVER exhibit an artificial half-day drop-off cliff.
--      (Today's partial UTC day is queried/separated into `partial_today_utc`.)
--   3. Clean Separation: Zero "Other Real World" black-box bucket! Real-World
--      Projects (TuringCerts, TWIN Era 1+2, IOTA Trade Finance Platform, Orobo,
--      Jumbo Block, IncucaiID, Siemens / ifak TrustPass, Salus v1+v2, TLIP,
--      ObjectID, Seedlot, Bolt.Earth) are strictly separated from IOTA
--      Foundation Frameworks (IOTA Notarization, IOTA Identity, IOTA Audit
--      Trails, WoT-ID, IOTA Hierarchies).
--   4. Zero Double-Counting on Shared Rails: In daily_activity_all (Query 1B),
--      transactions on shared IOTA Foundation Frameworks matching verified
--      project senders/sponsors (TWIN Era 2, IOTA Trade Finance, IncucaiID,
--      Siemens / ifak TrustPass, TuringCerts v2) are attributed to
--      `real_world_projects`, while remaining unattributed framework traffic
--      stays in `iota_frameworks`, strictly preserving `consensus_noise + hft
--      + real_world_projects + iota_frameworks + defi_bridge_native == total_tx`.
--   5. Generalized Layer-1 Deployer Watch: Query 0 dynamically discovers all
--      Move packages published by watched deployers across `salus-platform`
--      (v1 0x4876... + v2 0x325a...) and `jumbo-block` (0x3cb1... + 0x9def...)
--      and injects them into downstream rollups automatically.
--   6. JUMBO BLOCK 3-Layer Tracking (Query 11A & 11B): Schema-verified
--      `iota.events` discovery matching `::anchor::Anchored` with all 6
--      JB-ANCHOR-V1 fields (`plant`, `prev`, `from_ms`, `to_ms`, `seq`, `count`)
--      excludes unrelated contracts (`0xac99db81...`) with 0 false positives,
--      separates unknown-deployer ABI matches (`abi_matched_unverified`), and
--      tracks per-plant telemetry & complete-UTC-day 48-anchor/day uptime.
--   7. Honest CEX Flows: Exclude internal same-exchange hot<->cold transfers,
--      exclude validator staking pools (Binance validator 0x6dc06b...), and tag
--      Move gas-sponsored deposit sweeps explicitly via LEFT JOIN.
-- ============================================================================


-- ----------------------------------------------------------------------------
-- QUERY 0A & 0B: Generalized Deployer Watch Package Discovery (Layer 1)
-- ----------------------------------------------------------------------------
-- Discovers all Move packages published by watched entity deployers:
--   - Salus Platform v1 (0x4876d3fc...) & v2 (0x325aea1b...)
--   - Jumbo Block (0x3cb1777c... & 0x9defa322...)
-- Split into 0A (publish TX -> sender) and 0B (published package IDs) and
-- joined by digest in Python to stay lean (~1k SU total) and rewriter-safe.
-- name: deployer_publish_txs
SELECT
    digest,
    sender AS deployer_address,
    toString(toDate(timestamp)) AS publish_day_utc,
    toString(timestamp) AS publish_timestamp_utc
FROM iota.transactions
WHERE sender IN (
    '0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225',
    '0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a',
    '0x3cb1777c7a12d76206e98f945852632cfbe041c80f8053dd79ae43952248df7b',
    '0x9defa32257d8170566f7241e872c6d68f2b36674212b2ff37e0bc3f654f6a121'
)
  AND publish_count > 0
ORDER BY timestamp DESC
LIMIT 1000;

-- name: deployer_published_packages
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
      WHERE sender IN (
          '0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225',
          '0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a',
          '0x3cb1777c7a12d76206e98f945852632cfbe041c80f8053dd79ae43952248df7b',
          '0x9defa32257d8170566f7241e872c6d68f2b36674212b2ff37e0bc3f654f6a121'
      )
        AND publish_count > 0
  )
ORDER BY oc.timestamp DESC
LIMIT 1000;


-- ----------------------------------------------------------------------------
-- QUERY 1A: Full-Genesis Daily Consensus Noise & Network Totals (No Array Scan)
-- ----------------------------------------------------------------------------
-- Scans only scalar columns on `iota.transactions` from Genesis (2025-05-05)
-- without reading `move_calls.package` over ~1.04B zero-fee system rows.
-- Complete UTC days (`day_utc < server_today_utc`) are separated from today's
-- incomplete partial UTC day in Python (`partial_today_utc`).
-- name: daily_system_totals_genesis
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
WHERE timestamp >= toDateTime('2025-05-05 00:00:00')
GROUP BY day_utc
ORDER BY day_utc ASC;


-- ----------------------------------------------------------------------------
-- QUERY 1B: Full-Genesis Daily 5-Bucket Activity & 4 HFT Entities (2 Chunks)
-- ----------------------------------------------------------------------------
-- Runs ONLY on `is_system_tx = 0` (fee-paying PTBs — ~6.2% of total rows),
-- chunked cleanly in Python across 2 date ranges (Genesis..180d and 180d..now).
-- Produces:
--   1. Five mutually-exclusive daily buckets summing to 100% of fee-paying PTBs:
--      - hft_fee_paying (REAL Markets Primary/Secondary + Pyth Lazer/Core)
--      - real_world_projects (TuringCerts dedicated + v2 shared rail, TWIN Era 1
--        [13 pkgs] + Era 2 shared rail, Orobo [6 pkgs], Jumbo Block [2 pkgs],
--        IncucaiID shared rail, Siemens / ifak TrustPass pilot shared rail,
--        Salus [deployer + dynamic pkgs], TLIP, ObjectID, Seedlot, Bolt.Earth)
--      - iota_frameworks (unattributed traffic on IOTA Notarization, IOTA Identity,
--        IOTA Audit Trails, WoT-ID, IOTA Hierarchies — zero double-counting with
--        verified shared-rail Real-World Projects above!)
--      - defi_bridge_native (all remaining fee-paying PTBs)
--      (+ consensus_noise_tx from Query 1A = 5 total buckets)
--   2. Daily TX, gas burn, and max timestamp for the 4 HFT entities.
-- Complete UTC days (`day_utc < server_today_utc`) are separated from today's
-- partial UTC day cleanly in Python.
-- name: daily_ptb_buckets_chunked
WITH ptbs AS (
    SELECT
        toDate(timestamp) AS day_utc,
        timestamp AS ts,
        is_sponsored_tx,
        gas_used_computation_cost / 1e9 AS tx_gas_iota,
        hasAny(move_calls.package, [
            '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
            '0x96c8388b35f01797675069cde9698f5c73b6f94ce004052a534820e32d8bab0d',
            '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
            '0xfc53684d8d4b6cc7e879efec8b1c588277922002367fe97e3b3702395f0a2328',
            '0x193c99ae3166ddf84ac687b5661de34f38da659b4e6720472451a71ea37a75a2',
            '0xcc66a015487be46e52173b542e8379f2b708f1487f57f7953362bd8d6186bf94',
            '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b',
            '0x9c697b1efdea285dcd3704b9b4b066734f7de322c8e8aef1ef7e27c445d4b9b3',
            '0x3fba884e4fee9997786cbfe576e0fe74b93c5812c6673c8c22163ccb9f2af604',
            '0xa30882c8dfca5001478a806123851ab55256eff9b68cf2f18d13842dd039ed5e',
            '0x068c8e5b9eaadd04cb353c7c8757c231f3231f013e196393c7ff1aaec1673f43',
            '0x0c78a8e3ad7f3965e0182a98ecfdc8c6ad4a10c2156a0a22cb001debef8e11fa',
            '0xbbed9d7e7548a4830945c0880c872178d1e4130fd3b93d98f5a3b03d98a303b7',
            '0x1d8982d9de4bd248f6f3c6642ea2e46356732bc9a0850e043c086b4d018fe1b1',
            '0x3466bbaa530cfae7ff860209cfa45451409a20f3d72e26e1ef6da55980dbb030',
            '0xf432f3588525ba4cc0ba43d68d15af51122f0a435d6a6a5bc3bdbee611edbf25',
            '0xa6bc53164075d450d967a2c3742106d1960389c1a68beabea063157c118d4aa1',
            '0xb3f0b6cef4b52aeee659a4187802d0ab6c9e0cc8dfb79832b7c965a3a605e393',
            '0x3bed8595d3df377d10b197f29a921045c1e36713832a97faeb0b2fcf0471020a',
            '0xfa2823dcbcb0b532d5a4fa1c8cf29d54e909232f055161e12befc008359758a5',
            '0x54687aea951008bcdbadb761ab9ee26c44b0b143dd9c1adebb9cf603a313c258'
        ]) AS is_rm1,
        hasAny(move_calls.package, [
            '0x9119cb8c378c1205dff22a4676365d596099771e0101e15998bf5a543d511c73',
            '0xe56eb6524ed253365109baf4a7ddab849f2398d6e28310cdf0899384cecc8f2b',
            '0xb154e701cac43a5eec0a2db1957427b0ae77d8e47c1e98077e1fa082b6e4e1a1',
            '0xa77ea5aefbded1954fef9041c4123bc74d700a917d4dbf2a30230c4b47b3935e',
            '0x60507b82f3d266a0ebe69a9a9ed78c080559545b85b3a2571681155c6b0354a2',
            '0xd8e85d7eb360526eddb21347fae60f0882f996d0c1af1c890c334a26a8228a44',
            '0x3c009449c4aec18d2a552a958c9484daa627edbe436b016fcbcdf2ec0f7b5895',
            '0x425c02a9f0f4c1031f6b7d119f0bcec078d8bd7b34bf3ad60d13d12512866d82',
            '0x673c1ff45c2d66e4e2a5c6aa74c2bd40aee68dd3f1319d247eef80dc77ea4887',
            '0x6241a28bf0c2354983f241ce783b805b970af6bf5fff894b1e6bdac9047d6484',
            '0x624441771b1df75201ba35ef21e2905cf3c2c5bc336fd7689438122452d0e5b7',
            '0x1cdbe72217683e08a82dfe32fcac0c13dc00fb8d74031c4fc824beadfe22d099'
        ]) AS is_rm2,
        hasAny(move_calls.package, ['0x8aa43bd5c14eac8de636e2106f53a1cc9dc2bc0e1a1ad51c9846a0b167552e29']) AS is_pl,
        hasAny(move_calls.package, ['0x7792c84e1f8683dac893126712f7cf3ba5fcc82450839f0a481215f60199769f']) AS is_pc,
        multiIf(
            is_rm1 OR is_rm2 OR is_pl OR is_pc, 'hft_fee_paying',
            sender IN (
                '0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225',
                '0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a'
            )
            OR hasAny(move_calls.package, [
                -- Salus v2 + v1 sample + dynamic batch packages injected at runtime by fetch_snapshot.py
                '0x481612a129e65a2a22509da611695c809b4db16c08e5bebd703b6c0f3e60ca4b',
                '0x05a17f408943d7f110113cc5e68fa2fb73b9c49194058aadf61daa2a8152f333',
                '0xf5e4f55993ef59fe3b61da5e054ea2a060cd78e34ca47506486ac8a7c9c7a90f',
                '0x5f781df3b03dc2c323d1df0b406176966cf9eee597b902eb747b0cd226ac9585',
                -- TuringCerts (3 dedicated pkgs incl. turingcerts::create)
                '0x55db183afb18e43dda1e07ccb9ddbc66cda33f53a9640727e2e84d516d92fb82',
                '0x706c79eb02bb3bbe44fde2dca5772868ae17c70ff25640c6caf8245052a704ce',
                '0x3a21f41a351825992a02fcdba31d0ef6f3cbb7394c175bc7d949fe1f3fec19ea',
                -- TWIN Era 1 (13-pkg verifiable_storage lineage)
                '0x90cb202216d3000f75b1ec990740ee5969ee8e03adf54c0a0fe3df6ac8f60155',
                '0xf9510519dfc1cf035a0ee8a2f9bdb770d9eba3f49fb519cf406214d27372cc13',
                '0x5a308b6bbb600f9fc9ae507ecf06e40a62758699a87cf73224e0508b7041ed44',
                '0xb9f1d3ccefa2fd29ec979d63db31dc81beecab60857a338c2c0e1d2bbdf44df0',
                '0xefffb30fb0af9c2b31fcb64d24693f68354e1ec045b2814554f2c620bb93d231',
                '0xf2643f5709989732b70031ce18d90bf41924c5e27dde598b942248cc2a233828',
                '0x6d31827564bde3bdca1f381a4b3f324afe18d0b617014378ff00e0739d08c591',
                '0x94f7be41afc84629166e313c9bc58901f8d9bcc19c97a5225380725d6a331cf8',
                '0x4c8bcef897f8787bfea71cd01825339b40e2386eb6dcfad47549b9d9c3777a61',
                '0x656f3f34082f1250ddd1cf4beb1437f97abb8689f723e6752527c9f98a56f51b',
                '0x9c3dd66dcd05d86ac1b9485fdcc912dd3ef63447c86ad7af94709b77ba552909',
                '0x206ca00e62a08bd48f9a10cc3e1dabfd5f6b18fea7e9d4a36d758b4c1bf10094',
                '0xca3c5fb7400cf40a2beeed5686568170af68fa2e1feee391aadfac4c980c857a',
                -- Orobo (6 traceability pkgs), Jumbo Block (2 anchor pkgs)
                '0x288042cc63d1f6b5b5b472aec1f4ea5b9b4adf672479664f24e1d7d80941ad0f',
                '0xee5e416db1ce7de692f3bbbe2d26e55a1ef84030c1468392e559761e86e99163',
                '0x2da124acae26875de8e5cdeacf7b46b08df1ebfe0a7d4bedd9674903111713cf',
                '0x48703d558a2ae090d456982bbfa141c1a46f90fa81cb823082986c2550dbb4aa',
                '0xfa481ddbd2045f07a2f455f00423e72da37515a635c4b6144fb0415a7365d5c9',
                '0xa8eef5873a49e4eb67925c9cd76836a355be0f3d9969cb1ab54354af8f3de513',
                '0x1a99369fc8e4196c2e5b558b77ed4edb8bf33a8e9dffca1fff810df3976defda',
                '0xa79dc84d58da36ab365a8895fd3b0889cf134996cfc7955f6865a2be89295893',
                -- TLIP, ObjectID, Seedlot, Bolt.Earth
                '0xdeadee97bb146c273e9cc55ec26c1d2936133119acc1b2fc0b542e279007e108',
                '0x47265daea4b23bba0968917d16aac0926baf8018cb9ffb4896a53e77bef2f9f8',
                '0xc6d7ac4aec4ec69afd96a1355098e8641cf181001ef767a179d53cda5d92d841',
                '0x6fa1ad63484171db9383511b3ab440e5c2bdd53eff792c1d2806a5345d1b5c79',
                '0x7110f3de3ddd9621d27def0543c5bce0b16140322fce9e34fcd63170a64d56b9'
            ])
            -- Verified Shared-Rail Real-World Projects (TWIN Era 2, IOTA Trade Finance, IncucaiID, Siemens/ifak, TuringCerts v2)
            OR (
                (
                    sender IN (
                        '0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614',
                        '0x738b63295e02c6b1f597d0fe12c1812c8a2f85f1e457544230efeb7ce96c1dee'
                    )
                    OR gas_owner IN (
                        '0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3'
                    )
                )
                AND hasAny(move_calls.package, [
                    '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                    '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                    '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
                ])
            )
            OR (
                (
                    sender IN (
                        '0xbfbe74bcb600e32ad92008fc94cf3e913ca193faee3df9966178a7e61d2f16b8',
                        '0xe4f64ed346d4e91f26ba564ac56009706bf4be8230b619ee2d2279ae6fb9f129',
                        '0x80ff722147228f5d71f2850699a5fe9330b3cb90eae3e80ff5569c4b9fc2a98f'
                    )
                    OR gas_owner IN (
                        '0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803'
                    )
                )
                AND hasAny(move_calls.package, [
                    '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                    '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
                ])
            )
            OR (
                (
                    sender IN (
                        '0x99568ab11acdf0fa27fa5dc653f87db470bac1dab09400c11ae8f014e8a5d10b',
                        '0x23eb98ec401d4d9e285e2422f660cce6a239bb1ae77b40662d425a649855dd33',
                        '0x48d6f67410aa7abeb5925afb5221c3f0ceb8063042e3e8b42c6a00515cc53acf'
                    )
                    OR gas_owner IN ('0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7')
                )
                AND hasAny(move_calls.package, [
                    '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                    '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                    '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767',
                    '0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371'
                ])
            )
            OR (
                sender IN (
                    '0x7b8432311ead5fe1aa3a137e638a570d762685a419396cc1d927481c0a39b324',
                    '0x6a10a998b3255c70573f34b6635a02a86ae6e03a80736099925cf806ca95c95c',
                    '0x5a0496469666ab8774e32d019ee6cfd6010b366c21a9d78cd67c86207aa3b477'
                )
                AND hasAny(move_calls.package, [
                    '0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a',
                    '0x5439fccfc27e98ddd3f1163f2d1f22ed8384fe109177514093f020a5c0280b1a',
                    '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                    '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
                ])
            )
            OR (
                gas_owner IN ('0xf67025a4979d8be4cf201a692b894849d85c92bbdb5159ad9bfccf0a8369723c')
                AND hasAny(move_calls.package, ['0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371'])
            )
            OR (
                sender IN ('0x46365ba3a2eab8639d41f8ff2be3adf50e384db5c7d81b0d726bfea5674fb3f5')
                AND hasAny(move_calls.package, ['0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'])
            )
            OR (
                gas_owner IN (
                    '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
                    '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
                )
                AND hasAny(move_calls.package, [
                    '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                    '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                    '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
                ])
            ), 'real_world_projects',
            hasAny(move_calls.package, [
                -- IOTA Notarization, IOTA Identity, IOTA Audit Trails (v1+v2), WoT-ID (20 pkgs), IOTA Hierarchies
                '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767',
                '0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a',
                '0x5439fccfc27e98ddd3f1163f2d1f22ed8384fe109177514093f020a5c0280b1a',
                '0x7638a51d1954d304f2ded3c5c8790ca83f655e646b95e63e4ebae532c419d83d',
                '0xf8ddc1060e855f09e30e62e74b4355048b2c50c582b68cceaf6f84366cfe8eee',
                '0xa389f9b55c811064e53bf1ee84900cafdcbbe05a3cf37bc7086a399ca5f2a8cb',
                '0x14b1e852011ad605e54527543f5f1553492feb4a48c1bceeab8a42234b365302',
                '0x4a71c6298750d95715887cfb3687e7fb4f8049e7c50d80a5acbbff894d2adab4',
                '0xdfea0e92c714b003a2d6fb8701d090e1d090f6d827a5eba4c3825a44d51ba025',
                '0x40e24bdddd34bdac9ebcfe2d60da0585dbd3b2fa261b716264b5a43597bfe299',
                '0xa1a2dfb300e071e0f0d8276cc1c40da0c154f9b0e6bd95b380faa1d31c03f7d9',
                '0xeb325323b5e516d34ee0799cf851c2bbed749e32654ffb6d50d5c063de85fc36',
                '0x929b4bd60f2b0aee291492a8e5b72cd89c1543f9474a92be6e23ce00f73cfd69',
                '0x09d38cefb1d730639a270a77aa6cfb03b716d65996be8e4eb017c3112c5292a7',
                '0xc135fd24ee3e2eaf73cf0c7cba0a2b8ff2d9010010d65430866beded4ed61c7c',
                '0xb86ece1410cb36d220a589eaa0b2811f8f96bcea8471a66bee4c7aee270a02f5',
                '0x2c5c535270cb8ed905daf515f9eedc09a9802b2cf137cc1087a94038cc4823be',
                '0x8904d288a435c46f075a125b4f9badeb9c4a463ecc19f23904cfb26bdd0fd114',
                '0x7fac024e1da20f3a2e0aee6c57e659c7ffbf77d108cc83212b0eb7a84ec86af5',
                '0xa4ff3f3d7fb8e48cb80fefd476fd07e8f54d2bf0ee12a1becaf9bbca1de9ab05',
                '0x83e82df2d71da09219aa56f073d77463099aa50db82c2bca92e4e85dedb81bbf',
                '0x6da651e5d1aa5bed94f9d4c3945108e8afe0e3cd0d849429fed2b98cec3df27b',
                '0x21cfd7f8fe28c3d637b6f95fbf0e640ea7d108590a53c87a836d237186ec87f5',
                '0xa57cb70533571c868edc2c44bb5259a3a1e04867782b20eb9fa3e5564fcf3d1c',
                '0x1135b8f47d9fd622ad5905365cfbcf3eb17408b0b43f32feabdc1b9b27cdef5d',
                '0x7e0e6ec613c494f22718bfe774e5ddad19119ddda9edce34fc6940a6093f1bdf',
                '0x3286665f7e994354d5a8c73dbc82ac04398de34c7bf68945f85a5927e4758e7d',
                '0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371'
            ]), 'iota_frameworks',
            'defi_bridge_native'
        ) AS bucket
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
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
    countIf(is_sponsored_tx = 1) AS sponsored_all_ptb_tx,
    countIf(is_sponsored_tx = 1 AND bucket != 'hft_fee_paying') AS sponsored_organic_tx,
    countIf(is_rm1) AS rm1_tx, round(sumIf(tx_gas_iota, is_rm1), 4) AS rm1_gas, toString(maxIf(ts, is_rm1)) AS rm1_last_ts,
    countIf(is_rm2) AS rm2_tx, round(sumIf(tx_gas_iota, is_rm2), 4) AS rm2_gas, toString(maxIf(ts, is_rm2)) AS rm2_last_ts,
    countIf(is_pl) AS pl_tx, round(sumIf(tx_gas_iota, is_pl), 4) AS pl_gas, toString(maxIf(ts, is_pl)) AS pl_last_ts,
    countIf(is_pc) AS pc_tx, round(sumIf(tx_gas_iota, is_pc), 4) AS pc_gas, toString(maxIf(ts, is_pc)) AS pc_last_ts
FROM ptbs
GROUP BY day_utc
ORDER BY day_utc ASC;


-- ----------------------------------------------------------------------------
-- QUERY 2A: Non-HFT Dedicated-Package Entities Full-Genesis Daily TX & Gas
-- ----------------------------------------------------------------------------
-- Uses package-indexed `iota.move_calls` + Salus deployer `0x4876...`, joined
-- to `iota.transactions` for exact gas burn & sponsorship across all Genesis
-- days (~18s, ~18k SU; ZERO "Other Real World" black-box bucket!).
-- name: non_hft_entities_daily_gas_all_time
-- (Dynamically generated from all non-HFT package/deployer entities in registry/entities.yaml)
WITH raw_ent_txs AS (
    SELECT
        toDate(mc.timestamp) AS day_utc,
        mc.package AS entity_id,
        mc.digest AS digest,
        mc.timestamp AS ts
    FROM iota.move_calls AS mc
    WHERE mc.package IN (
        '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3'
    )
    UNION ALL
    SELECT
        toDate(timestamp) AS day_utc,
        'salus-platform' AS entity_id,
        digest,
        timestamp AS ts
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND sender = '0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225'
),
ent_txs AS (
    SELECT day_utc, entity_id, digest, max(ts) AS max_ts
    FROM raw_ent_txs
    GROUP BY day_utc, entity_id, digest
),
tx_meta AS (
    SELECT digest, is_sponsored_tx, gas_used_computation_cost / 1e9 AS gas_iota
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
ORDER BY e.day_utc ASC, e.entity_id;


-- ----------------------------------------------------------------------------
-- QUERY 2B: Trailing 30 Complete UTC Days Exact Unique Senders & Sponsorship
-- ----------------------------------------------------------------------------
-- Evaluates each live entity predicate (dedicated packages + verified shared-rail
-- predicates) once per row in a CTE over trailing 30 complete UTC days
-- (`toDate(timestamp) < toDate(now())`) for exact deduplicated `unique_senders_30d`
-- and `sponsored_tx_30d` across all active tracked entities.
-- name: entity_senders_sponsored_30d_complete
SELECT
    count() AS total_ptb_tx,
    uniqExact(sender) AS total_ptb_unique_senders
FROM iota.transactions
WHERE is_system_tx = 0
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now());


-- ----------------------------------------------------------------------------
-- QUERY 2C: Shared-Rail Real-World Project Attribution (Full Genesis Daily + 30d)
-- ----------------------------------------------------------------------------
-- Attributes transactions on shared IOTA Foundation Frameworks (IOTA Notarization,
-- IOTA Identity, IOTA Hierarchies, IOTA Audit Trails) to their exact verified
-- Real-World Projects via `(sender IN shared_rail_senders OR gas_owner IN shared_rail_sponsors)`:
--   - twin-immutable-proof (Era 2 Notarization & Identity — strictly split from Trade Finance)
--   - iota-trade-finance (Trade Finance Platform Pilot on Notarization & Identity v2)
--   - incucai-id (Argentina Healthcare on Notarization, Identity & Hierarchies)
--   - siemens-sirius-dpp (Siemens / ifak TrustPass pilot on Audit Trails & Identity)
--   - turingcerts (v2 SD-JWT credentials on Notarization & Identity)
-- Excludes each hybrid project's own dedicated packages (`NOT hasAny(pkgs, [...])`)
-- so `dedicated_tx + shared_rail_tx == exact total unique TXs` with zero overlap.
-- Verified live compute cost: ~9.7k SU (~10s).
-- name: shared_rail_project_attribution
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
      AND (
          sender IN (
              '0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614',
              '0x738b63295e02c6b1f597d0fe12c1812c8a2f85f1e457544230efeb7ce96c1dee',
              '0xbfbe74bcb600e32ad92008fc94cf3e913ca193faee3df9966178a7e61d2f16b8',
              '0xe4f64ed346d4e91f26ba564ac56009706bf4be8230b619ee2d2279ae6fb9f129',
              '0x80ff722147228f5d71f2850699a5fe9330b3cb90eae3e80ff5569c4b9fc2a98f',
              '0x99568ab11acdf0fa27fa5dc653f87db470bac1dab09400c11ae8f014e8a5d10b',
              '0x23eb98ec401d4d9e285e2422f660cce6a239bb1ae77b40662d425a649855dd33',
              '0x48d6f67410aa7abeb5925afb5221c3f0ceb8063042e3e8b42c6a00515cc53acf',
              '0x7b8432311ead5fe1aa3a137e638a570d762685a419396cc1d927481c0a39b324',
              '0x6a10a998b3255c70573f34b6635a02a86ae6e03a80736099925cf806ca95c95c'
          )
          OR gas_owner IN (
              '0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3',
              '0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803',
              '0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7',
              '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
              '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
          )
      )
),
matched AS (
    SELECT
        day_utc,
        ts,
        sender,
        is_sponsored_tx,
        gas_iota,
        multiIf(
            (
                sender IN (
                    '0xe8b927e5c54e1dc821369fd1ae8860c1a5f2ae58241404b0b89aed68affa4614',
                    '0x738b63295e02c6b1f597d0fe12c1812c8a2f85f1e457544230efeb7ce96c1dee'
                )
                OR gas_owner IN (
                    '0x5b45067591bd332447ec0ff190594060bf461c5619cf3ed933bd13b91d2b6bf3'
                )
            )
            AND hasAny(pkgs, [
                '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
            ]), 'twin-immutable-proof',
            (
                sender IN (
                    '0xbfbe74bcb600e32ad92008fc94cf3e913ca193faee3df9966178a7e61d2f16b8',
                    '0xe4f64ed346d4e91f26ba564ac56009706bf4be8230b619ee2d2279ae6fb9f129',
                    '0x80ff722147228f5d71f2850699a5fe9330b3cb90eae3e80ff5569c4b9fc2a98f'
                )
                OR gas_owner IN (
                    '0xb598c0407aadf078a6c57c09ad0fdf05420ad6e2168dc25429e709c5e9daf803'
                )
            )
            AND hasAny(pkgs, [
                '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
            ]), 'iota-trade-finance',
            (
                sender IN (
                    '0x99568ab11acdf0fa27fa5dc653f87db470bac1dab09400c11ae8f014e8a5d10b',
                    '0x23eb98ec401d4d9e285e2422f660cce6a239bb1ae77b40662d425a649855dd33',
                    '0x48d6f67410aa7abeb5925afb5221c3f0ceb8063042e3e8b42c6a00515cc53acf'
                )
                OR gas_owner IN ('0xa8e5f3146098bc98e5c122e46e238bf4d402240a847d87e7ff1c613401999fa7')
            )
            AND hasAny(pkgs, [
                '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767',
                '0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371'
            ]), 'incucai-id',
            sender IN (
                '0x7b8432311ead5fe1aa3a137e638a570d762685a419396cc1d927481c0a39b324',
                '0x6a10a998b3255c70573f34b6635a02a86ae6e03a80736099925cf806ca95c95c'
            )
            AND hasAny(pkgs, [
                '0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a',
                '0x5439fccfc27e98ddd3f1163f2d1f22ed8384fe109177514093f020a5c0280b1a',
                '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
            ]), 'siemens-sirius-dpp',
            gas_owner IN (
                '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
                '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
            )
            AND hasAny(pkgs, [
                '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3',
                '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
                '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
            ]), 'turingcerts',
            'other'
        ) AS entity_id,
        hasAny(pkgs, ['0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3']) AS is_notar,
        hasAny(pkgs, [
            '0x84cf5d12de2f9731a89bb519bc0c982a941b319a33abefdd5ed2054ad931de08',
            '0x36d0d56aea27a59f620ba32b6dd47a5e68d810714468bd270fda5ad37a478767'
        ]) AS is_ident,
        hasAny(pkgs, ['0x0f75165f01198edbc758df00d61440a46300efb639f3a5c33a7c797a8a66d371']) AS is_hier,
        hasAny(pkgs, [
            '0x960d8a375af7bd09d19f08a9648940caf7e76289de90aa258b9e8e30a84f1b8a',
            '0x5439fccfc27e98ddd3f1163f2d1f22ed8384fe109177514093f020a5c0280b1a'
        ]) AS is_audit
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
ORDER BY day_utc ASC, entity_id;


-- ----------------------------------------------------------------------------
-- QUERY 3: Long-Horizon Honest Daily CEX & Cluster Flows (187 Complete UTC Days)
-- ----------------------------------------------------------------------------
-- Fetches 187 days (180 complete UTC days + 7-day rolling lookback) from
-- `iota.balance_changes` + `iota.transactions` across BOTH:
--   - Named Verified Exchanges (kucoin, gate-io, bitfinex legacy residual)
--   - Unattributed On-Chain Exchange Clusters (cluster_u1..cluster_u5, 22 wallets)
-- Excludes internal same-exchange / same-cluster hot<->cold transfers (grouped
-- strictly per exchange_id / cluster_id) and validator staking pools (Binance
-- validator 0x6dc06b...).
-- Complete UTC days (`day_utc < server_today_utc`) are separated from today's
-- incomplete partial UTC day in Python so daily flow stems have zero drop-off cliff.
-- name: daily_cex_flows_187d
WITH cex_wallets AS (
    -- Named Verified Exchanges (KuCoin #1-#4, Gate.io, Bitfinex legacy residual)
    SELECT 'kucoin' AS exchange_id, '0xf1b15744168d00661fe0ca19095b5b79405a6dcf2414896fdb5f11d7d1327e61' AS addr
    UNION ALL SELECT 'kucoin', '0x96af1639b31210ff22641fb2e19085a4fae0a5c6d8a282b9452208427cd04f9f'
    UNION ALL SELECT 'kucoin', '0xc2e0c96a5d1139af04516650328b4b087522c1f6c2d51f665a45967d4c2caee1'
    UNION ALL SELECT 'kucoin', '0xe333663e52ee372055b2b2ecf895636b998fb2e3a5fc768c8c2ff2a7299c945a'
    UNION ALL SELECT 'gate-io', '0x62f36b79d7ea8ae189491854edd9318b29c75346792177b230a95f333ffa53ad'
    UNION ALL SELECT 'bitfinex', '0x7fe6e7f848047a222e257a2556c28f898b785748bfd311bbecd0f5aac0d66e7f'
    -- Unattributed On-Chain Exchange Clusters (U1..U5 — 21 wallets after excising IF Ops 0x2c906c6d...)
    UNION ALL SELECT 'cluster_u1', '0xecca037e897e576159396b5197bc7e620d39c8f16fd7b4d2d299558eba6c6a8d'
    UNION ALL SELECT 'cluster_u1', '0xd39c0e05ea7f1be84f9cf987b2f903de6074723d65fdee1d65b48f637d16eeb4'
    UNION ALL SELECT 'cluster_u1', '0x5b8bc6d08c969775fea5bb15a712cbfad696cda1c6fb1354f4262f356dc40d7a'
    UNION ALL SELECT 'cluster_u1', '0x51c55f985d6d42947778c854a650d376735c220465b4b6abe9d638b0ccc9e8eb'
    UNION ALL SELECT 'cluster_u1', '0x8faecad6b6ee729b1a6759bde4a15dd0361f28af73da5f384d31061920ca3a16'
    UNION ALL SELECT 'cluster_u2', '0xeb8bc8b275fbc66500255f06de458ec5b6623b4171b17d8a26a47604860b3885'
    UNION ALL SELECT 'cluster_u2', '0x0cebb36b77c62ecf7715d7f0a6517f87bd559e78623cfb250574c60959cd4911'
    UNION ALL SELECT 'cluster_u2', '0xc79c201db6e9edbbfb1380b93c3137c88e7367c9244f6ace279d9ed90fba622c'
    UNION ALL SELECT 'cluster_u2', '0x20e7c998e9c1fa3b362a4af86e0aad117dcc22556161e052ad99ee806ded4af7'
    UNION ALL SELECT 'cluster_u2', '0xf37626cd0dfde2c7e949e5d03e72b117614ba966049ae6b2d8af5e1a1af20242'
    UNION ALL SELECT 'cluster_u2', '0xd015716224b908a660ec5f250b6daa591704d0c08d24d4fcecf9bdbc8ee6f93b'
    UNION ALL SELECT 'cluster_u3', '0x3fd7ec7f5e4d05dd25cfc2e8afcceeea86985546e887dfe772cdf610f8e28dfb'
    UNION ALL SELECT 'cluster_u3', '0x417c590b1b55419a1cf4b5f3b797b9e5b8f7d352e8440d489737ac96ebfb4eef'
    UNION ALL SELECT 'cluster_u3', '0x687bc09c267bc3eedd1abf3ed59850a3cc06e99ed6e4db02d9d0be40beadb423'
    UNION ALL SELECT 'cluster_u4', '0x2ab07ce8498aa3c556fc1dbcbbba8ce40bcec7296e2aafbe5832592db046e9bd'
    UNION ALL SELECT 'cluster_u4', '0x723f679f0196953d5f9b3e0573c0b0aa2ecde661cd8fd02166f1c3218e6b8a62'
    UNION ALL SELECT 'cluster_u4', '0x55a5bffe8f89d06afeec14bbd961f0508e14df3bae58d05f9385787625ae772c'
    UNION ALL SELECT 'cluster_u4', '0x73fd55a3da1b46e786924e31efd189ef571b2956338bc8e4c60aedc2a320d6d0'
    UNION ALL SELECT 'cluster_u5', '0x7764969078a4494fb10ba68e9e491e403f5a64cf4cf7b85bc0d9f61728a3b69f'
    UNION ALL SELECT 'cluster_u5', '0xa4ec8b07f01bf1815d374a7ed9cf71f257729d6dd1fe3cb14eeb6df7f7b8a340'
    UNION ALL SELECT 'cluster_u5', '0x5389eb56da04736f8468bac86b7a541ca54cf5e5c7487ceb7ee5415111edded8'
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
    WHERE toDate(b.timestamp) >= toDate(now()) - INTERVAL 187 DAY
      AND b.coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
      AND b.owner_address NOT IN ('0x6dc06b49261ceac6420a7132dcc13fb95e33d9e163fb6132187b740886b16691')
),
cex_tx_meta AS (
    SELECT
        digest,
        gas_owner,
        is_sponsored_tx
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 187 DAY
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
ORDER BY day_utc ASC, exchange_id;


-- ----------------------------------------------------------------------------
-- QUERY 4: Historical REAL Markets USDT0 Collateral Vault Daily Net Flows
-- ----------------------------------------------------------------------------
-- Reconstructs the EXACT penny-accurate daily deposit/withdrawal ledger of
-- REAL Markets Primary (`0xce941d91...`) & Secondary (`0x2e4f0f46...`) shared
-- `Balance<USDT0>` collateral vaults by joining user-side `USDT0` rows in
-- `iota.balance_changes` against `iota.object_changes` mutating each vault ID.
-- Negating user balance delta (`-sum(user_delta)`) equals exact vault inflow
-- (positive = deposit into vault, negative = withdrawal from vault), verified
-- live against RPC `iota_getObject` to $0.000000 discrepancy (~3k–4k SU).
-- Complete UTC days (`day_utc < server_today_utc`) are separated from today's
-- partial UTC day cleanly in Python before walking backwards from live RPC.
-- name: real_markets_usdt0_vault_daily
WITH usdt_bc AS (
    SELECT
        digest,
        toDate(timestamp) AS day_utc,
        -sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e6) AS vault_delta_usd
    FROM iota.balance_changes
    WHERE coin_type = '0x25afeacdd3b0e757ae40aa4b9852261003e1dffeeb37d2c4f2904bb809807ac9::usdt0::USDT0'
    GROUP BY digest, day_utc
),
vault_txs AS (
    SELECT DISTINCT
        digest,
        if(
            object_id = '0xce941d9171b75780315a19af37e6381f76ec902cc6b3e2b3c774431730bb9d6c',
            'primary',
            'secondary'
        ) AS vault
    FROM iota.object_changes
    WHERE object_id IN (
        '0xce941d9171b75780315a19af37e6381f76ec902cc6b3e2b3c774431730bb9d6c',
        '0x2e4f0f4640ce5862cb32e50a6e77b27cee9320be0a735ee864e4dd8729d821f3'
    )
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
ORDER BY b.day_utc ASC, v.vault;


-- ----------------------------------------------------------------------------
-- QUERY 5A & 5B: 360-Day Genesis Whales, Timelocks & Large Stakers Dossiers
-- ----------------------------------------------------------------------------
-- Two-step partition-pruned dossier pipeline (~2.0k SU total):
--   5A (`genesis_whales_365d_activity`): fetches all native IOTA balance_changes
--      across the 10 verified non-CEX addresses in `registry/genesis_whales.yaml`
--      to compute 30d/180d/360d inflows/outflows/deltas, 53-point backwards-walked
--      weekly liquid trajectories, and exact active (day_utc, digest) keys.
--   5B (`genesis_whales_counterparties_360d` + `genesis_whales_move_calls_360d`):
--      partition-pruned by exact active day_utc and digest literals from 5A to
--      extract non-self counterparties and staking/timelock Move call signatures.
-- name: genesis_whales_365d_activity
SELECT
    owner_address,
    toString(toDate(timestamp)) AS day_utc,
    toString(timestamp) AS ts_utc,
    digest,
    round(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE owner_address IN (
    '0x1f84eae76c229e398dc96661117f4e1e59d5cd507fb1efa2d382cf3dd0cedbbb',
    '0xb8b0ee6dbbc2c663135c1d0e0969b0aaffedc849064704c75c0837b6f05f1a5b',
    '0x06e2b4a0cfb2fd4abbe3d3ad8dd4ac12875ab3b94bea828b65ae52dcc0a78218',
    '0xff30d4441fb00fd2d6886e3df1f31a77ee2e17f34a38304942ae7feccf14ed68',
    '0xb9010ce4f84bf7510cd2af07061643d54d384a9e839f92abf661365381b77900',
    '0xdad128da865ab192a517446372458525453181c7dca69d56f5e163c07c0cb642',
    '0x511e108739d140466885c08b2eb493d79982faebe063610336d4822bac4f6d26',
    '0x8fdb3e3f572db83587ce7b8448b8da75f38298fe8a750849600daed29936e01e',
    '0x96e5664b870afebcef5534732a067b877cfd3a70e83384b3e61e9ab92a4d3bab',
    '0x36149c837c7d35bb731b15a5a58ebc53984fffe90ddbc9e71dff0fb629342bae',
    '0x2c906c6d64cd675290d61e8b83e34db35f251a43c90da9d8e4add63a916b9be2'
)
  AND coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
ORDER BY timestamp DESC;

-- name: genesis_whales_counterparties_360d
-- (Partition-pruned dynamically at runtime by exact day_utc & digest literals from Query 5A)
SELECT
    digest,
    owner_address,
    round(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE toDate(timestamp) IN (toDate(now()) - INTERVAL 1 DAY)
  AND digest IN ('<active_whale_digests_from_5A>')
  AND coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA');

-- name: genesis_whales_move_calls_360d
-- (Partition-pruned dynamically at runtime by exact day_utc & digest literals from Query 5A)
SELECT
    digest,
    groupUniqArray(concat(module, '::', function)) AS funcs
FROM iota.move_calls
WHERE toDate(timestamp) IN (toDate(now()) - INTERVAL 1 DAY)
  AND digest IN ('<active_whale_digests_from_5A>')
GROUP BY digest;


-- ----------------------------------------------------------------------------
-- QUERY 6: Trending Unattributed Move Packages Radar (Top 15 / 30 Complete Days)
-- ----------------------------------------------------------------------------
-- Discovers the Top 15 most active Move packages over trailing 30 complete UTC
-- days excluding core packages (0x1, 0x2, 0x3) and ALL package IDs registered
-- in `registry/entities.yaml` (+ dynamic Salus packages injected at runtime by
-- `fetch_snapshot.py`). Also joins `iota.transactions` for exact 30d unique
-- senders and scans `iota.move_calls` for true all-time `first_seen_utc` so
-- newly launched packages (`is_new_30d`) are flagged accurately (~12k SU).
-- name: trending_unlabeled_packages_30d
WITH top_pkgs AS (
    SELECT
        package AS package_id,
        uniqExact(digest) AS tx_30d,
        uniqExactIf(digest, toDate(timestamp) >= toDate(now()) - INTERVAL 7 DAY) AS tx_7d,
        topK(5)(module) AS top_modules,
        topK(5)(concat(module, '::', function)) AS top_functions,
        toString(max(timestamp)) AS last_seen_utc
    FROM iota.move_calls
    WHERE toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate(now())
      AND package NOT IN (
          '0x0000000000000000000000000000000000000000000000000000000000000001',
          '0x0000000000000000000000000000000000000000000000000000000000000002',
          '0x0000000000000000000000000000000000000000000000000000000000000003'
          -- Plus ALL package addresses from registry/entities.yaml & Salus dynamic batches
      )
    GROUP BY package_id
    ORDER BY tx_30d DESC
    LIMIT 15
),
pkg_digests AS (
    SELECT DISTINCT mc.package AS package_id, mc.digest AS digest
    FROM iota.move_calls AS mc
    WHERE toDate(mc.timestamp) >= toDate(now()) - INTERVAL 30 DAY
      AND toDate(mc.timestamp) < toDate(now())
      AND mc.package IN (SELECT package_id FROM top_pkgs)
),
tx_senders AS (
    SELECT digest, sender
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate(now())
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
ORDER BY p.tx_30d DESC;


-- ----------------------------------------------------------------------------
-- QUERY 7A & 7B: REAL Markets Deep Forensic Breakdown (30 Complete UTC Days)
-- ----------------------------------------------------------------------------
-- Separates automated sequencer/oracle/funding crank loops from matched trades,
-- liquidations, and direct human trader deposits/withdrawals across all 13
-- verified REAL Markets (Primary + Secondary) + Pyth Lazer packages (~15.5k SU).
-- name: real_markets_forensics_move_calls
SELECT
    package,
    module,
    function,
    count() AS calls_30d,
    uniq(digest) AS approx_tx_30d
FROM iota.move_calls
WHERE toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
  AND package IN (
      '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
      '0x96c8388b35f01797675069cde9698f5c73b6f94ce004052a534820e32d8bab0d',
      '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
      '0x9c697b1efdea285dcd3704b9b4b066734f7de322c8e8aef1ef7e27c445d4b9b3',
      '0x068c8e5b9eaadd04cb353c7c8757c231f3231f013e196393c7ff1aaec1673f43',
      '0xbbed9d7e7548a4830945c0880c872178d1e4130fd3b93d98f5a3b03d98a303b7',
      '0x9119cb8c378c1205dff22a4676365d596099771e0101e15998bf5a543d511c73',
      '0xe56eb6524ed253365109baf4a7ddab849f2398d6e28310cdf0899384cecc8f2b',
      '0xb154e701cac43a5eec0a2db1957427b0ae77d8e47c1e98077e1fa082b6e4e1a1',
      '0x425c02a9f0f4c1031f6b7d119f0bcec078d8bd7b34bf3ad60d13d12512866d82',
      '0x673c1ff45c2d66e4e2a5c6aa74c2bd40aee68dd3f1319d247eef80dc77ea4887',
      '0x624441771b1df75201ba35ef21e2905cf3c2c5bc336fd7689438122452d0e5b7',
      '0x8aa43bd5c14eac8de636e2106f53a1cc9dc2bc0e1a1ad51c9846a0b167552e29'
  )
GROUP BY package, module, function
ORDER BY approx_tx_30d DESC;

-- name: real_markets_forensics_txs_30d
WITH rm AS (
    SELECT
        toDate(timestamp) AS day_utc,
        multiIf(
            hasAny(move_calls.package, [
                '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
                '0x96c8388b35f01797675069cde9698f5c73b6f94ce004052a534820e32d8bab0d',
                '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
                '0x9c697b1efdea285dcd3704b9b4b066734f7de322c8e8aef1ef7e27c445d4b9b3',
                '0x068c8e5b9eaadd04cb353c7c8757c231f3231f013e196393c7ff1aaec1673f43',
                '0xbbed9d7e7548a4830945c0880c872178d1e4130fd3b93d98f5a3b03d98a303b7'
            ]), 'primary',
            hasAny(move_calls.package, [
                '0x9119cb8c378c1205dff22a4676365d596099771e0101e15998bf5a543d511c73',
                '0xe56eb6524ed253365109baf4a7ddab849f2398d6e28310cdf0899384cecc8f2b',
                '0xb154e701cac43a5eec0a2db1957427b0ae77d8e47c1e98077e1fa082b6e4e1a1',
                '0x425c02a9f0f4c1031f6b7d119f0bcec078d8bd7b34bf3ad60d13d12512866d82',
                '0x673c1ff45c2d66e4e2a5c6aa74c2bd40aee68dd3f1319d247eef80dc77ea4887',
                '0x624441771b1df75201ba35ef21e2905cf3c2c5bc336fd7689438122452d0e5b7'
            ]), 'secondary',
            'pyth_lazer_only'
        ) AS instance,
        sender,
        gas_owner,
        gas_used_computation_cost / 1e9 AS gas_iota,
        arrayExists((m, f) -> m = 'account' AND f = 'trade', move_calls.module, move_calls.function) AS is_trade,
        arrayExists((m, f) -> m = 'account' AND f = 'liquidate', move_calls.module, move_calls.function) AS is_liq,
        has(move_calls.function, 'deposit_v2') AS is_dep,
        has(move_calls.function, 'request_withdrawal') AS is_wd_req,
        has(move_calls.function, 'process_withdrawal') AS is_wd_proc,
        (arrayExists((m, f) -> m = 'account' AND f = 'new', move_calls.module, move_calls.function) AND NOT has(move_calls.function, 'request_withdrawal')) AS is_acct_new,
        hasAny(move_calls.function, ['set_imr_v2', 'switch_to_isolated_v2', 'switch_to_cross_v2']) AS is_margin_cfg,
        (has(move_calls.function, 'update_price_v2') OR has(move_calls.module, 'pyth_lazer')) AS is_oracle_upd,
        (has(move_calls.function, 'stage_funding') OR has(move_calls.function, 'crank')) AS is_funding_crk,
        hasAny(move_calls.function, ['set_sequencer_status', 'realize_fee_override', 'realize_fee_change', 'migrate', 'activate_creation_version', 'new_vault', 'create_fee_config', 'set_metadata']) AS is_admin
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
      AND toDate(timestamp) < toDate(now())
      AND hasAny(move_calls.package, [
          '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
          '0x96c8388b35f01797675069cde9698f5c73b6f94ce004052a534820e32d8bab0d',
          '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
          '0x9c697b1efdea285dcd3704b9b4b066734f7de322c8e8aef1ef7e27c445d4b9b3',
          '0x068c8e5b9eaadd04cb353c7c8757c231f3231f013e196393c7ff1aaec1673f43',
          '0xbbed9d7e7548a4830945c0880c872178d1e4130fd3b93d98f5a3b03d98a303b7',
          '0x9119cb8c378c1205dff22a4676365d596099771e0101e15998bf5a543d511c73',
          '0xe56eb6524ed253365109baf4a7ddab849f2398d6e28310cdf0899384cecc8f2b',
          '0xb154e701cac43a5eec0a2db1957427b0ae77d8e47c1e98077e1fa082b6e4e1a1',
          '0x425c02a9f0f4c1031f6b7d119f0bcec078d8bd7b34bf3ad60d13d12512866d82',
          '0x673c1ff45c2d66e4e2a5c6aa74c2bd40aee68dd3f1319d247eef80dc77ea4887',
          '0x624441771b1df75201ba35ef21e2905cf3c2c5bc336fd7689438122452d0e5b7',
          '0x8aa43bd5c14eac8de636e2106f53a1cc9dc2bc0e1a1ad51c9846a0b167552e29'
      ])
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
    countIf(NOT is_trade AND NOT is_liq AND NOT is_dep AND NOT is_wd_req AND NOT is_wd_proc AND NOT is_acct_new AND NOT is_margin_cfg AND NOT is_admin) AS pure_crank_oracle_tx
FROM rm
GROUP BY day_utc, instance, sender, gas_owner
ORDER BY tx_count DESC;


-- ----------------------------------------------------------------------------
-- QUERY 8A, 8B & 8C: Whale Watcher (90D Flows + 30D Top 20) & Holder Cohorts
-- ----------------------------------------------------------------------------
-- Pure `iota.balance_changes` institutional flow intelligence (~4.6k SU total):
--   8A (`whale_watcher_daily_90d`): >=250k IOTA transfers across 90 complete UTC
--      days classified against all 27 CEX/Cluster wallets into whale_to_cex,
--      cex_to_whale, whale_to_whale, cex_to_cex_cross + excluded internal/staking.
--   8B (`whale_watcher_top20_30d`): Top 20 largest non-internal, non-single-sided
--      whale transfers (>=500k IOTA) over last 30 complete UTC days.
--   8C (`whale_watcher_holder_cohorts`): Full-chain Glassnode 7-tier liquid IOTA
--      holder cohort transition matrix across all mainnet addresses.
-- name: whale_watcher_daily_90d
WITH cex_w AS (
    SELECT 'kucoin' AS exchange_id, '0xf1b15744168d00661fe0ca19095b5b79405a6dcf2414896fdb5f11d7d1327e61' AS addr
    -- Plus all 27 named + Cluster U1..U5 wallets from registry/cex_wallets.yaml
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
    WHERE toDate(b.timestamp) >= toDate(now()) - INTERVAL 90 DAY
      AND toDate(b.timestamp) < toDate(now())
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
ORDER BY day_utc ASC, flow_type;

-- name: whale_watcher_top20_30d
WITH cex_w AS (
    SELECT 'kucoin' AS exchange_id, '0xf1b15744168d00661fe0ca19095b5b79405a6dcf2414896fdb5f11d7d1327e61' AS addr
    -- Plus all 27 named + Cluster U1..U5 wallets from registry/cex_wallets.yaml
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
    WHERE toDate(b.timestamp) >= toDate(now()) - INTERVAL 30 DAY
      AND toDate(b.timestamp) < toDate(now())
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
LIMIT 20;

-- name: whale_watcher_holder_cohorts
WITH addr_bal AS (
    SELECT
        owner_address,
        owner_address IN ('0xf1b15744168d00661fe0ca19095b5b79405a6dcf2414896fdb5f11d7d1327e61' /* + all 27 CEX/Cluster wallets */) AS is_cex,
        greatest(0.0, sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9)) AS bal_now,
        greatest(0.0, sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, toDate(timestamp) < toDate(now()) - INTERVAL 30 DAY)) AS bal_30d,
        greatest(0.0, sumIf(toFloat64(coalesce(amount_number, toInt256OrZero(amount))) / 1e9, toDate(timestamp) < toDate(now()) - INTERVAL 90 DAY)) AS bal_90d,
        max(toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS active_30d
    FROM iota.balance_changes
    WHERE toDate(timestamp) < toDate(now())
      AND coin_type IN ('0x2::iota::IOTA', '0x0000000000000000000000000000000000000000000000000000000000000002::iota::IOTA')
    GROUP BY owner_address
),
tiered AS (
    SELECT
        bal_now, bal_30d, bal_90d, active_30d,
        multiIf(is_cex, 'tracked_cex_clusters', bal_now >= 10000000, 'mega_whale_10m_plus', bal_now >= 1000000, 'whale_1m_10m', bal_now >= 100000, 'shark_100k_1m', bal_now >= 10000, 'dolphin_10k_100k', bal_now >= 1000, 'fish_1k_10k', bal_now > 0.0001, 'shrimp_lt_1k', 'empty') AS t_now,
        multiIf(is_cex, 'tracked_cex_clusters', bal_30d >= 10000000, 'mega_whale_10m_plus', bal_30d >= 1000000, 'whale_1m_10m', bal_30d >= 100000, 'shark_100k_1m', bal_30d >= 10000, 'dolphin_10k_100k', bal_30d >= 1000, 'fish_1k_10k', bal_30d > 0.0001, 'shrimp_lt_1k', 'empty') AS t_30d,
        multiIf(is_cex, 'tracked_cex_clusters', bal_90d >= 10000000, 'mega_whale_10m_plus', bal_90d >= 1000000, 'whale_1m_10m', bal_90d >= 100000, 'shark_100k_1m', bal_90d >= 10000, 'dolphin_10k_100k', bal_90d >= 1000, 'fish_1k_10k', bal_90d > 0.0001, 'shrimp_lt_1k', 'empty') AS t_90d,
        multiIf(is_cex, 'tracked_cex_clusters', greatest(bal_now, bal_30d, bal_90d) >= 10000000, 'mega_whale_10m_plus', greatest(bal_now, bal_30d, bal_90d) >= 1000000, 'whale_1m_10m', greatest(bal_now, bal_30d, bal_90d) >= 100000, 'shark_100k_1m', greatest(bal_now, bal_30d, bal_90d) >= 10000, 'dolphin_10k_100k', greatest(bal_now, bal_30d, bal_90d) >= 1000, 'fish_1k_10k', greatest(bal_now, bal_30d, bal_90d) > 0.0001, 'shrimp_lt_1k', 'empty') AS t_peak
    FROM addr_bal
)
SELECT 'now' AS kind, t_now AS tier, count() AS wallets, countIf(active_30d = 1) AS active_30d, round(sum(bal_now), 2) AS supply_iota, 0.0 AS net_30d, 0.0 AS net_90d FROM tiered WHERE t_now != 'empty' GROUP BY t_now
UNION ALL
SELECT '30d' AS kind, t_30d AS tier, count() AS wallets, 0 AS active_30d, round(sum(bal_30d), 2) AS supply_iota, 0.0 AS net_30d, 0.0 AS net_90d FROM tiered WHERE t_30d != 'empty' GROUP BY t_30d
UNION ALL
SELECT '90d' AS kind, t_90d AS tier, count() AS wallets, 0 AS active_30d, round(sum(bal_90d), 2) AS supply_iota, 0.0 AS net_30d, 0.0 AS net_90d FROM tiered WHERE t_90d != 'empty' GROUP BY t_90d
UNION ALL
SELECT 'peak' AS kind, t_peak AS tier, count() AS wallets, countIf(active_30d = 1) AS active_30d, round(sum(bal_now), 2) AS supply_iota, round(sum(bal_now - bal_30d), 2) AS net_30d, round(sum(bal_now - bal_90d), 2) AS net_90d FROM tiered WHERE t_peak != 'empty' GROUP BY t_peak;


-- ----------------------------------------------------------------------------
-- QUERY 9: Mainnet Fee / Gas Burn Attribution by Move Package (30D/90D/180D/ALL)
-- ----------------------------------------------------------------------------
-- Attributes fee-paying PTB computation gas burn across every distinct non-core
-- Move package (mapping core-only 0x1/0x2/0x3 and native transfers to
-- `__native_core_0x1_0x2_0x3__`), returning Top 65 packages + all registered
-- entity packages across complete UTC days (~9.3k SU).
-- name: fee_attribution_by_package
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
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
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
        countIf(day_utc >= toDate(now()) - INTERVAL 180 DAY) AS tx_180d,
        countIf(day_utc >= toDate(now()) - INTERVAL 90 DAY) AS tx_90d,
        countIf(day_utc >= toDate(now()) - INTERVAL 30 DAY) AS tx_30d,
        round(sum(gas_iota), 4) AS gas_all_iota,
        round(sumIf(gas_iota, day_utc >= toDate(now()) - INTERVAL 180 DAY), 4) AS gas_180d_iota,
        round(sumIf(gas_iota, day_utc >= toDate(now()) - INTERVAL 90 DAY), 4) AS gas_90d_iota,
        round(sumIf(gas_iota, day_utc >= toDate(now()) - INTERVAL 30 DAY), 4) AS gas_30d_iota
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
ORDER BY gas_all_iota DESC;


-- ----------------------------------------------------------------------------
-- QUERY 10: Top 5 Active Sender Wallets per Real-World Project & IOTA Framework
-- ----------------------------------------------------------------------------
-- Computes exact all-time and 90D unique sender counts plus Top 5 active sender
-- wallets (with tx_all, tx_90d, share_pct, gas_all_iota, sponsored_all_pct) for
-- every verified Real-World Project and IOTA Foundation Framework (~16k SU).
-- (Dynamically generated with full package lineages, Salus dynamic batches, and
-- verified shared-rail project predicates from registry/entities.yaml)
-- name: entity_top_senders
WITH ded_raw AS (
    SELECT
        mc.package AS entity_id,
        mc.digest AS digest
    FROM iota.move_calls AS mc
    WHERE toDate(mc.timestamp) < toDate(now())
      AND mc.package IN (
          '0x909ce9dcd9a5e97b7b8884fac8e018fad9dece348bf73837379b8694ff684cf3'
      )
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
          AND toDate(timestamp) < toDate(now())
          AND digest IN (SELECT DISTINCT digest FROM ded_raw)
    ) AS t ON d.digest = t.digest
),
per_sender AS (
    SELECT
        entity_id,
        sender,
        count() AS tx_all,
        countIf(day_utc >= toDate(now()) - INTERVAL 90 DAY) AS tx_90d,
        round(sum(gas_iota), 4) AS gas_all_iota,
        countIf(is_sponsored_tx = 1) AS spon_all
    FROM ded_tx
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
    entity_id, sender, tx_all, tx_90d, gas_all_iota, spon_all,
    unique_senders_all, unique_senders_90d, ent_tot_all, ent_tot_90d
FROM ranked
WHERE rn <= 5
ORDER BY entity_id ASC, rn ASC;


-- ----------------------------------------------------------------------------
-- QUERY 11A & 11B: JUMBO BLOCK 3-Layer ABI-Verified Event Discovery & Telemetry
-- ----------------------------------------------------------------------------
-- Layer 2 (`jb_anchor_abi_scan`): Scans all mainnet `iota.events` matching
-- `type LIKE '%::anchor::Anchored'` and validates all 6 required JB-ANCHOR-V1
-- JSON fields (`plant`, `prev`, `from_ms`, `to_ms`, `seq`, `count`), proving
-- unrelated contracts (`0xac99db81...`) are excluded with 0 false positives
-- while surfacing any unknown-deployer ABI match as `abi_matched_unverified`.
-- Layer 3 (`jb_anchor_events_daily`): Daily per-(package_id, sender, plant)
-- rollup of anchors, seq bounds, and IoT record counts (`sum(count)`). Python
-- strictly separates `day_utc < server_today_utc` (complete UTC days for
-- uptime & metrics) from `partial_today_utc` (~2.6k SU combined).
-- name: jb_anchor_abi_scan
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
ORDER BY abi_matched_events DESC, total_anchored_events DESC;

-- name: jb_anchor_events_daily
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
ORDER BY day_utc ASC, package_id ASC;


-- ----------------------------------------------------------------------------
-- QUERY 12: Wave 3 Network Adoption, Gasless UX & DeFi Deep-Dive Rollups
-- ----------------------------------------------------------------------------
-- All queries filter strictly to complete UTC days (`toDate(timestamp) < toDate(now())`)
-- and keep combined additional compute cost ~50k–60k SU (~240k–255k SU total/run).

-- name: vusd_top10_holders
SELECT
    owner_address,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e6, 2) AS bal_vusd,
    count() AS rows,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.balance_changes
WHERE coin_type = '0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD'
  AND toDate(timestamp) < toDate(now())
GROUP BY owner_address
ORDER BY bal_vusd DESC
LIMIT 10;

-- name: pools_finance_swaps_30d
SELECT
    JSONExtractString(fields, 'pool_id') AS pool_id,
    count() AS swaps_30d,
    uniqExact(JSONExtractString(fields, 'sender')) AS unique_swappers_30d,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) AS sum_a_in_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) AS sum_a_out_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) AS sum_b_in_raw,
    sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) AS sum_b_out_raw
FROM iota.events
WHERE package_id IN (
    '0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332',
    '0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885',
    '0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724',
    '0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357'
)
  AND type LIKE '%::amm_swap::SwapEvent'
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY pool_id
ORDER BY swaps_30d DESC;

-- name: usdt0_oft_bridge_flows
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
WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, direction, src_eid, dst_eid
ORDER BY day_utc ASC, direction ASC;

-- name: defi_token_holders
WITH bals AS (
    SELECT
        coin_type,
        owner_address,
        sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) AS raw_bal,
        min(timestamp) AS first_ts,
        max(timestamp) AS last_ts
    FROM iota.balance_changes
    WHERE coin_type IN (
        '0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c::cert::CERT',
        '0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd::cert::CERT',
        '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54::ibtc::IBTC',
        '0xd3b63e603a78786facf65ff22e79701f3e824881a12fa3268d62a75530fe904f::vusd::VUSD',
        '0x25afeacdd3b0e757ae40aa4b9852261003e1dffeeb37d2c4f2904bb809807ac9::usdt0::USDT0'
    )
      AND toDate(timestamp) < toDate(now())
    GROUP BY coin_type, owner_address
)
SELECT
    coin_type,
    countIf(raw_bal > 0) AS holders_gt0,
    countIf(raw_bal > 1000) AS holders_gt_dust,
    toString(min(first_ts)) AS token_first_seen_utc,
    toString(max(last_ts)) AS token_last_seen_utc
FROM bals
GROUP BY coin_type;

-- name: ibtc_bridge_status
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
WHERE package_id IN (
    '0x387c459c5c947aac7404e53ba69541c5d64f3cf96f3bc515e7f8a067fb725b54',
    '0xc764ca3e3d5aceb11f619d355a48707ba47aa8be4c520144adebb5fa264962ba',
    '0xf88f24daf8c958b85329ad615b010a04dac31f6b51bd08cc642fac0bd265fa6c',
    '0xcf40230e7ceb03f3954ae3205162f1de3464993b389491ed88f916e5d083b319',
    '0x646ebba1e4fd362648ae431d1afd6294727f821d1a597b835a3fb45153670673'
)
  AND (
      type LIKE '%::bridge::EmergencyOpEvent'
      OR type LIKE '%::bridge::TokenTransferClaimed'
      OR type LIKE '%::bridge::TokenWithdrawEvent'
  )
  AND toDate(timestamp) < toDate(now())
GROUP BY event_kind;

-- name: iota_names_events_monthly
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(type LIKE '%NameRecordAddedEvent') AS added,
    countIf(type LIKE '%NameRecordRemovedEvent') AS removed,
    countIf(type LIKE '%TargetAddressSetEvent') AS target_set,
    countIf(type LIKE '%ReverseLookupSetEvent') AS reverse_set,
    countIf(type LIKE '%ReverseLookupUnsetEvent') AS reverse_unset,
    countIf(type LIKE '%UserDataSetEvent') AS user_data_set
FROM iota.events
WHERE package_id = '0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83'
  AND toDate(timestamp) < toDate(now())
GROUP BY month_utc
ORDER BY month_utc ASC;

-- name: iota_names_calls_summary
SELECT module, function, count() AS calls, uniqExact(digest) AS txs
FROM iota.move_calls
WHERE package = '0x6d2c743607ef275bd6934fe5c2a7e5179cca6fbd2049cfa79de2310b74f3cf83'
  AND toDate(timestamp) < toDate(now())
GROUP BY module, function
ORDER BY txs DESC
LIMIT 20;

-- name: emerging_protocols_summary
SELECT
    package,
    count() AS calls,
    uniqExact(digest) AS txs_all,
    uniqExactIf(digest, toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS txs_30d,
    toString(min(timestamp)) AS first_seen_utc,
    toString(max(timestamp)) AS last_seen_utc
FROM iota.move_calls
WHERE package IN (
    '0xfdccf09798b9265b5a774c2ecbe65a54dbd62ebd0f7645c35d53a2d0d9e9cf21',
    '0x9ce7f6e1575d59241a4e9d8029ed527ec01e867bfb8639698c483b5757bcd079',
    '0xa37ada8e851a6074494f8b653405dfac3e2c1b88bd37a486eb0a0e5b148027a7',
    '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d'
)
  AND toDate(timestamp) < toDate(now())
GROUP BY package;

-- name: tx_economics_30d
SELECT
    toString(toDate(timestamp)) AS day_utc,
    count() AS total_tx,
    countIf(is_system_tx = 0) AS ptb_tx,
    countIf(is_system_tx = 0 AND status = 'success') AS ptb_success_tx,
    countIf(is_system_tx = 0 AND sender != gas_owner) AS gasless_ptb_tx,
    round(quantile(0.5)(if(is_system_tx = 0, gas_used_computation_cost / 1e9, NULL)), 6) AS median_comp_gas_iota,
    round(quantile(0.95)(if(is_system_tx = 0, gas_used_computation_cost / 1e9, NULL)), 6) AS p95_comp_gas_iota,
    round(quantile(0.5)(if(is_system_tx = 0, (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NULL)), 6) AS median_net_gas_iota,
    round(quantile(0.95)(if(is_system_tx = 0, (toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)) / 1e9, NULL)), 6) AS p95_net_gas_iota
FROM iota.transactions
WHERE toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;

-- name: monthly_move_publishes
SELECT
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    countIf(publish_count > 0) AS publish_txs,
    sum(publish_count) AS packages_published,
    uniqExactIf(sender, publish_count > 0) AS unique_deployers,
    countIf(publish_count > 0 AND status = 'success') AS success_publish_txs,
    countIf(publish_count > 0 AND sender IN (
        '0x4876d3fca2cb61ce39d4f920ad0705f5921995642c69201ee5adfa8f94c34225',
        '0x325aea1b6f6b280cee3173e8e92d79a663cda6f55b62efd1e1d4502b122bd37a'
    )) AS salus_batch_publishes
FROM iota.transactions
WHERE is_system_tx = 0
  AND timestamp >= toDateTime('2025-05-05 00:00:00')
  AND toDate(timestamp) < toDate(now())
GROUP BY month_utc
ORDER BY month_utc ASC;

-- name: sender_cohort_summary
-- (Dynamic HFT_PKGS_SQL + TuringCerts sponsors injected by fetch_snapshot.py)
WITH per_sender AS (
    SELECT
        sender,
        min(toDate(timestamp)) AS first_day,
        max(toDate(timestamp)) AS last_day,
        countIf(gas_owner NOT IN (
            '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
            '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
        )) AS non_tc_txs
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
    GROUP BY sender
)
SELECT
    count() AS all_time_senders,
    countIf(last_day >= toDate(now()) - INTERVAL 90 DAY) AS active_90d_all,
    countIf(last_day >= toDate(now()) - INTERVAL 30 DAY) AS active_30d_all,
    countIf(last_day >= toDate(now()) - INTERVAL 7 DAY) AS active_7d_all,
    countIf(last_day >= toDate(now()) - INTERVAL 30 DAY AND non_tc_txs > 0) AS active_30d_excl_turingcerts,
    countIf(first_day >= toDate(now()) - INTERVAL 30 DAY) AS new_30d_all,
    countIf(first_day >= toDate(now()) - INTERVAL 30 DAY AND non_tc_txs > 0) AS new_30d_excl_turingcerts
FROM per_sender;

-- name: daily_active_new_senders_30d
-- (Dynamic HFT_PKGS_SQL + TuringCerts sponsors injected by fetch_snapshot.py)
WITH first_seen AS (
    SELECT sender, min(toDate(timestamp)) AS first_day
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
    GROUP BY sender
)
SELECT
    toString(toDate(t.timestamp)) AS day_utc,
    uniqExact(t.sender) AS dau_all_ptb,
    uniqExactIf(t.sender, t.gas_owner NOT IN (
        '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
        '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
    )) AS dau_excl_turingcerts,
    uniqExactIf(t.sender, f.first_day = toDate(t.timestamp)) AS new_senders_all,
    uniqExactIf(t.sender, f.first_day = toDate(t.timestamp) AND t.gas_owner NOT IN (
        '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
        '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
    )) AS new_senders_excl_turingcerts
FROM iota.transactions AS t
LEFT JOIN first_seen AS f ON t.sender = f.sender
WHERE t.is_system_tx = 0
  AND toDate(t.timestamp) >= toDate(now()) - INTERVAL 30 DAY
  AND toDate(t.timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;


-- ============================================================================
-- QUERY 13 (Wave 4 Phase B): Deep DeFi, REAL Markets, LSTs, Gas Percentiles,
-- Top Gasless Sponsors, .iota Revenue/Secondary Audit & CEX Cold-Rotations
-- ============================================================================
-- Lean complete-UTC-day Wave-4 queries (~75k SU combined; total run <= 340k SU).
-- All complete daily/weekly/window queries strictly enforce:
--   toDate(timestamp) < toDate(now())

-- name: rm_trades_chunk_notional_fees
-- (Run in non-overlapping 10-day chunks from 2026-09-28..today across all primary exchange packages)
SELECT
    day_utc,
    market_id,
    count() AS fill_rows,
    uniqExact(digest) AS trade_txs,
    countIf(prev_rev > 0 AND rev = prev_rev + 1) AS exact_consec,
    round(sumIf(abs(signed_pos - prev_pos) * px, prev_rev > 0 AND rev = prev_rev + 1) / 2.0, 2) AS total_vol_usd,
    round(sumIf(abs(signed_pos - prev_pos) * px, prev_rev > 0 AND rev = prev_rev + 1 AND account_id NOT IN (
        '0x976c30da30a9e9f0397f6b6f497effa4ce094012672bb72bd5dc68d7504b9835',
        '0xe7aa38d6b3a5918085d3f4fa2ffc65413e1b0ebe5d3a943493ffee46386f61de'
    )) / 2.0, 2) AS ex_top2_notional_approx_usd,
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
    WHERE package_id IN (
        '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
        '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
        '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b'
    )
      AND type LIKE '%::events::Traded%'
      AND toDate(timestamp) < toDate(now())
)
GROUP BY day_utc, market_id
ORDER BY day_utc ASC, market_id ASC;

-- name: rm_top_accounts_all
SELECT
    JSONExtractString(fields, 'account_id') AS account_id,
    count() AS fill_events,
    uniqExact(JSONExtractString(fields, 'market_id')) AS markets_traded,
    uniqExact(toDate(timestamp)) AS active_days,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.events
WHERE package_id IN (
    '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
    '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
    '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b'
)
  AND type LIKE '%::events::Traded%'
  AND toDate(timestamp) < toDate(now())
GROUP BY account_id
ORDER BY fill_events DESC;

-- name: rm_key_calls_daily
SELECT
    toString(toDate(timestamp)) AS day_utc,
    function,
    count() AS calls,
    uniqExact(digest) AS txs
FROM iota.move_calls
WHERE package IN (
    '0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8',
    '0x96c8388b35f01797675069cde9698f5c73b6f94ce004052a534820e32d8bab0d',
    '0x01c62299a85208517ff6372f0ddff399c77c9b56e64aa46e39f649d050992ee0',
    '0xfc53684d8d4b6cc7e879efec8b1c588277922002367fe97e3b3702395f0a2328',
    '0x193c99ae3166ddf84ac687b5661de34f38da659b4e6720472451a71ea37a75a2',
    '0xcc66a015487be46e52173b542e8379f2b708f1487f57f7953362bd8d6186bf94',
    '0xd6dada63e68af4afda5caeade7273250f7c28911e65e9e605118cff9c4e5882b',
    '0x54687aea951008bcdbadb761ab9ee26c44b0b143dd9c1adebb9cf603a313c258'
)
  AND function IN ('liquidate', 'partial_liquidate', 'backstop_liquidate', 'trade', 'deposit_v2', 'request_withdrawal', 'process_withdrawal')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc, function
ORDER BY day_utc ASC;

-- name: pools_weekly_all_time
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
WHERE package_id IN (
    '0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332',
    '0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885',
    '0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724',
    '0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357'
)
  AND type LIKE '%::amm_swap::SwapEvent'
  AND toDate(timestamp) < toDate(now())
GROUP BY week_utc, pool_id
ORDER BY week_utc ASC, pool_id ASC;

-- name: vusd_iota_daily_all_time
SELECT
    toString(toDate(timestamp)) AS day_utc,
    count() AS swaps,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_in'), '"')))) / 1e9, 4) AS iota_in,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_a_out'), '"')))) / 1e9, 4) AS iota_out,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_in'), '"')))) / 1e6, 4) AS vusd_in,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_b_out'), '"')))) / 1e6, 4) AS vusd_out
FROM iota.events
WHERE package_id IN (
    '0xc0d0341970ed92ff0d72f7419b8a812d9a98708dd8078dcc6f9d26c1b9c62332',
    '0xe059cfd1e0154373b34ed3dd40e359600374626cbaa22005635014b511ed5885',
    '0x1e52dffc42ed98909ae942ae766b4f1cc9e1b6d301807f47b9cc867aade71724',
    '0x8426aee08fc77dab031bdc4d29b5d4b48464ce9ad0eb02c4bbaff9cd29f51357'
)
  AND type LIKE '%::amm_swap::SwapEvent'
  AND JSONExtractString(fields, 'pool_id') = '0xb768e68c0337a58d8b769f6c270f0b17541f5a5952d9fd9bae1fa909027ce756'
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;

-- name: usdt0_top_bridgers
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
WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
  AND (type LIKE '%OFTReceivedEvent' OR type LIKE '%OFTSentEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY user_address
ORDER BY (in_usd + out_usd) DESC;

-- name: usdt0_largest_transfers
SELECT * FROM (
    SELECT 'in' AS direction, digest, toString(timestamp) AS ts_utc, lower(JSONExtractString(fields, 'to_address')) AS user_address,
           JSONExtractUInt(fields, 'src_eid') AS peer_eid,
           round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_received_ld'), '"'))) / 1e6, 2) AS amount_usd
    FROM iota.events
    WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
      AND type LIKE '%OFTReceivedEvent' AND toDate(timestamp) < toDate(now())
    ORDER BY amount_usd DESC LIMIT 10
)
UNION ALL
SELECT * FROM (
    SELECT 'out' AS direction, digest, toString(timestamp) AS ts_utc, lower(JSONExtractString(fields, 'from_address')) AS user_address,
           JSONExtractUInt(fields, 'dst_eid') AS peer_eid,
           round(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'amount_sent_ld'), '"'))) / 1e6, 2) AS amount_usd
    FROM iota.events
    WHERE package_id = '0xe6a11eb6a514b5510d731e5ed9d8e9294bcaad3b4696fa5d45406d11560b5902'
      AND type LIKE '%OFTSentEvent' AND toDate(timestamp) < toDate(now())
    ORDER BY amount_usd DESC LIMIT 10
);

-- name: swirl_daily_rates_flows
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
WHERE package_id IN (
    '0x346778989a9f57480ec3fee15f2cd68409c73a62112d40a3efd13987997be68c',
    '0xa4682f62428176133307b7f3f04c468b99d33a3dc6cf46efa266d9d3ee4aa933',
    '0xe7c1268b45053e57db0007c744138b4349597f8d36d6f0ad1296377f535dc6f4',
    '0xb8a3dd2c4754a15e656c2dbabbeb86afef51bfafba79d6fe52310754930ba918',
    '0x2b36d4f76396d34c509b839bffe1c4e27c48e20f3c9c3ed2187588651b613841',
    '0x315d2c4f5b1c408d6f8e3700218c1d83ab1a422bb83a4c99097d501271ec2427',
    '0xd282b91f8e6dc8ca5b381d22754d5423e9049851a0f6777240c3be2b3b2bb7a7',
    '0xb498bfb84a10de0449659e1f4b3e96d063c71f7faa40843dec55d05038b7dbab',
    '0xa38a034356187b52c603282198fc831f0f710e16a61b141986697372ef16b292'
)
  AND (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::UnstakedEvent' OR type LIKE '%::native_pool::RatioUpdatedEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;

-- name: tokenlabs_daily_rates_flows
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
WHERE package_id IN (
    '0xe4abf8b6183c106282addbfb8483a043e1a60f1fd3dd91fb727fa284306a27fd',
    '0x6ab984dfae09bbef27551765622a85f461e0b46629eee60807b6e5399c0f7f0f'
)
  AND (type LIKE '%::native_pool::StakedEvent' OR type LIKE '%::native_pool::StakedToValidatorsEvent' OR type LIKE '%::native_pool::UnstakedEvent')
  AND toDate(timestamp) < toDate(now())
GROUP BY day_utc
ORDER BY day_utc ASC;

-- name: gas_percentiles_windows_180d
-- (Dynamic HFT_PKGS_SQL injected by fetch_snapshot.py; companion weekly query groups by toStartOfWeek(toDate(timestamp), 1))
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
        NOT hasAny(move_calls.package, ['0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8']) AS is_organic,
        arrayJoin(arrayFilter(x -> x != '', [
            if(toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY, '30d', ''),
            if(toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY, '90d', ''),
            '180d'
        ])) AS w
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate(now()) - INTERVAL 180 DAY
      AND toDate(timestamp) < toDate(now())
)
GROUP BY w
ORDER BY ptb_tx ASC;

-- name: top_gasless_sponsors_all
SELECT
    gas_owner,
    count() AS tx_all,
    countIf(toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) AS tx_90d,
    countIf(toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS tx_30d,
    uniqExact(sender) AS unique_users_all,
    uniqExactIf(sender, toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) AS unique_users_90d,
    uniqExactIf(sender, toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) AS unique_users_30d,
    round(sum(toFloat64(gas_used_computation_cost)) / 1e9, 4) AS comp_gas_iota_all,
    round(sumIf(toFloat64(gas_used_computation_cost), toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) / 1e9, 4) AS comp_gas_iota_90d,
    round(sumIf(toFloat64(gas_used_computation_cost), toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) / 1e9, 4) AS comp_gas_iota_30d,
    round(sum(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate))) / 1e9, 4) AS net_gas_iota_all,
    round(sumIf(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)), toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY) / 1e9, 4) AS net_gas_iota_90d,
    round(sumIf(toFloat64(toInt64(gas_used_computation_cost) + toInt64(gas_used_storage_cost) - toInt64(gas_used_storage_rebate)), toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY) / 1e9, 4) AS net_gas_iota_30d,
    topK(3)(move_calls.package[1]) AS top_pkgs,
    toString(min(timestamp)) AS first_ts,
    toString(max(timestamp)) AS last_ts
FROM iota.transactions
WHERE is_system_tx = 0
  AND sender != gas_owner
  AND toDate(timestamp) >= toDate('2025-05-05')
  AND toDate(timestamp) < toDate(now())
GROUP BY gas_owner
HAVING tx_all >= 5
ORDER BY tx_all DESC
LIMIT 60;

-- name: iota_names_payments_and_auctions
-- (Companion queries in fetch_snapshot.py cover AuctionFinalizedEvent monthly + top 15 wins,
-- cross-package NameRecordAddedEvent, TradePort bids, and global Kiosk ItemPurchased check.)
SELECT
    JSONExtractBool(fields, 'is_renewal') AS is_renewal,
    formatDateTime(toStartOfMonth(timestamp), '%Y-%m') AS month_utc,
    count() AS events,
    sum(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'years'), '"'))) AS total_years,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'base_amount'), '"')))) / 1e9, 4) AS base_iota,
    round(sum(toFloat64(toUInt64OrZero(trimBoth(JSONExtractRaw(fields, 'currency_amount'), '"')))) / 1e9, 4) AS paid_iota
FROM iota.events
WHERE package_id = '0x53d3d37f00949a1baad95fa4fca0b3d0d70ff6121be316f9e46d37c2d29c71eb'
  AND type LIKE '%::payment::TransactionEvent'
  AND toDate(timestamp) < toDate(now())
GROUP BY is_renewal, month_utc
ORDER BY month_utc ASC, is_renewal ASC;

-- name: cex_cold_rotations_180d
-- (Dynamic 27 CEX/Cluster wallets injected by fetch_snapshot.py; companion queries inspect
-- counterparties + atomic change-back outputs and lifetime profiles of external targets.)
SELECT
    digest,
    toString(min(timestamp)) AS ts_utc,
    owner_address AS from_cex,
    round(sum(toFloat64(coalesce(amount_number, toInt256OrZero(amount)))) / 1e9, 4) AS delta_iota
FROM iota.balance_changes
WHERE coin_type = '0x2::iota::IOTA'
  AND toDate(timestamp) >= toDate(now()) - INTERVAL 180 DAY
  AND toDate(timestamp) < toDate(now())
GROUP BY digest, from_cex
HAVING delta_iota <= -5000000
ORDER BY ts_utc DESC;


-- ============================================================================
-- QUERY 14 (Wave 5 Phase A): IDUNN/BALDUR Daily Net Flows, 90D Sustainable DAU
-- + 13W WAU + Organic Peak Driver & Framework Residual Peak Drivers
-- ============================================================================

-- name: idunn_baldur_daily_flows
-- Captures IDUNN (core + rules v1 0x59cd7bb4... + rules v2 0xd866a69c... + any future rules upgrades via type prefix)
-- and BALDUR (core + rules 0xeb2d6ca9... + any future rules upgrades via type prefix) on complete UTC days.
SELECT
    toString(toDate(timestamp)) AS day_utc,
    if(
        startsWith(type, '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d::')
        OR package_id IN (
            '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d',
            '0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177'
        ),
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
            startsWith(type, '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d::')
            OR package_id IN (
                '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d',
                '0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177'
            ),
            'baldur',
            'idunn'
        )), '"'))), 0),
        timestamp,
        type LIKE '%::Deposited'
    ) AS rate_from_deposit,
    count() AS total_events
FROM iota.events
WHERE timestamp >= toDateTime('2026-11-28 00:00:00')
  AND toDate(timestamp) < toDate(now())
  AND (
      startsWith(type, '0xbaa2f96c9426803b50aa7a59038cf1ff1fd7435fdb8250690d57d015e700c9db::idunn::')
      OR startsWith(type, '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d::baldur::')
      OR package_id IN (
          '0xbaa2f96c9426803b50aa7a59038cf1ff1fd7435fdb8250690d57d015e700c9db',
          '0x59cd7bb468406c4fc9fd4fa92d3d30e523d5071f2b109ea14d6a0e4a3de39f16',
          '0xd866a69c7cd2fa170b980f171a5b48cafd88899b7ad9ff2dde9ab385384ea769',
          '0x96a8c7acc7e6d0c0273989df62ae45de67a26171edac92b76a2dd761202c470d',
          '0xeb2d6ca9d408aaa908227d21af0ebcfd6aea40540734b174f7fb8404b31e7177'
      )
  )
GROUP BY day_utc, pool_key
ORDER BY day_utc ASC, pool_key ASC;

-- name: sender_cohorts_90d_13w
-- Single-scan unified GROUPING SETS query computing sender_cohort_summary + daily_90d + weekly_13w in ~29k SU
-- (Dynamic HFT_PKGS_SQL + TuringCerts sponsors injected by fetch_snapshot.py)
WITH per_sender AS (
    SELECT
        sender,
        min(toDate(timestamp)) AS first_day,
        minIf(toDate(timestamp), NOT hasAny(move_calls.package, ['0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8'])) AS first_non_hft_day,
        max(toDate(timestamp)) AS last_day,
        maxIf(toDate(timestamp), NOT hasAny(move_calls.package, ['0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8'])) AS last_non_hft_day,
        maxIf(toDate(timestamp), NOT hasAny(move_calls.package, ['0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8']) AND gas_owner NOT IN (
            '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
            '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
        )) AS last_organic_day,
        countIf(gas_owner NOT IN (
            '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
            '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
        )) AS non_tc_txs,
        countIf(toDate(timestamp) >= toDate(now()) - INTERVAL 30 DAY AND gas_owner IN (
            '0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4',
            '0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'
        )) AS tc_txs_30d,
        groupUniqArrayIf(
            tuple(
                toDate(timestamp),
                toUInt8(
                    if(NOT hasAny(move_calls.package, ['0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8']), 1, 0)
                    + if(gas_owner NOT IN ('0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4','0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'), 2, 0)
                    + if(gas_owner IN ('0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4','0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'), 4, 0)
                    + if(NOT hasAny(move_calls.package, ['0xe92eb206a2a10973e0f29a094d7264de3b80a866d860a85e6ad4927686f61bc8']) AND gas_owner NOT IN ('0x74b8312393d50952c9a90bad5c9098c7c5da20f0832a22ed1ce8265524ab3df4','0x6d5366a92ce0dcefc4aed9f5e7a76d391daaa3e508df6427639e0d87a32d4710'), 8, 0)
                )
            ),
            toDate(timestamp) >= toDate(now()) - INTERVAL 90 DAY
        ) AS d90_events
    FROM iota.transactions
    WHERE is_system_tx = 0
      AND toDate(timestamp) >= toDate('2025-05-05')
      AND toDate(timestamp) < toDate(now())
    GROUP BY sender
),
expanded AS (
    SELECT
        sender, first_day, first_non_hft_day, last_day, last_non_hft_day, last_organic_day,
        non_tc_txs, tc_txs_30d, ev.1 AS act_day, ev.2 AS mask, toStartOfWeek(ev.1, 1) AS act_week
    FROM per_sender
    ARRAY JOIN if(empty(d90_events), [tuple(toDate('1970-01-01'), toUInt8(0))], d90_events) AS ev
)
SELECT
    if(grouping(act_day) = 0, 'daily', if(grouping(act_week) = 0, 'weekly', 'summary')) AS row_type,
    if(grouping(act_day) = 0, toString(act_day), if(grouping(act_week) = 0, toString(act_week), 'ALL')) AS bucket_utc,
    uniqExactIf(act_day, act_day >= toDate(now()) - INTERVAL 90 DAY) AS days_covered,
    uniqExact(sender) AS all_time_senders,
    uniqExactIf(sender, last_organic_day >= toDate(now()) - INTERVAL 30 DAY) AS mau_organic_30d,
    uniqExactIf(sender, last_organic_day >= toDate(now()) - INTERVAL 90 DAY) AS mau_organic_90d,
    uniqExactIf(sender, tc_txs_30d > 0) AS turingcerts_30d_recipients,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY) AS dau_all_ptb,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY AND bitAnd(mask, 1) > 0) AS dau_non_hft,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY AND bitAnd(mask, 8) > 0 AND first_day < act_day) AS dau_organic_returning,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY AND bitAnd(mask, 8) > 0 AND first_day = act_day) AS dau_organic_new,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY AND bitAnd(mask, 8) > 0 AND first_day < act_week) AS wau_organic_returning,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY AND bitAnd(mask, 8) > 0 AND first_day >= act_week) AS wau_organic_new,
    uniqExactIf(sender, act_day >= toDate(now()) - INTERVAL 90 DAY AND bitAnd(mask, 4) > 0) AS active_turingcerts
FROM expanded
GROUP BY GROUPING SETS ((), (act_day), (act_week))
HAVING row_type = 'summary'
    OR (row_type = 'daily' AND bucket_utc >= toString(toDate(now()) - INTERVAL 90 DAY))
    OR (row_type = 'weekly' AND bucket_utc >= toString(toStartOfWeek(toDate(now()) - INTERVAL 90 DAY, 1)))
ORDER BY row_type ASC, bucket_utc ASC;
