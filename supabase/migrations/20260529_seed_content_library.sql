-- ============================================================================
-- Migration: seed_content_library
-- Date: 2026-05-29
-- Purpose:
--   Seeds the content_library table with 80 entries spanning all game
--   categories (DEGEN, BUILDER, SOCIAL, CHAOS), difficulties (EASY, MEDIUM,
--   HARD), and modes (SOLO, SOCIAL, BOTH). Each entry has a type (TRUTH or
--   DARE) and a requirement that maps to an action in the frontend.
--
-- Requirement reference:
--   none     → No off-chain action required (truths, simple dares)
--   cast     → Post about the result (onchain submitDare + share)
--   swap     → Execute a swap via Uniswap link
--   follow   → Follow a user via Warpcast link
--   mint     → Mint the BareIt Coward NFT
--   transfer → Send a small amount of ETH
--
-- Idempotent:
--   Wrapped in DO $$ ... $$ — only seeds if table is empty.
--   Safe to run on any environment.
-- ============================================================================

BEGIN;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.content_library LIMIT 1) THEN

        -- ==================== TRUTH ====================

        -- DEGEN
        INSERT INTO public.content_library (type, category, mode, difficulty, content, requirement) VALUES
        ('TRUTH', 'DEGEN', 'SOLO', 'EASY',  'What was the last thing you aped into without reading the tokenomics?', 'none'),
        ('TRUTH', 'DEGEN', 'SOLO', 'EASY',  'What is the most amount of gas you have wasted on a failed tx?', 'none'),
        ('TRUTH', 'DEGEN', 'SOLO', 'MEDIUM', 'What is the highest slippage you have accepted on a swap?', 'none'),
        ('TRUTH', 'DEGEN', 'SOLO', 'MEDIUM', 'Have you ever bought a token just because of a meme? Which one?', 'none'),
        ('TRUTH', 'DEGEN', 'SOLO', 'HARD',  'What is the biggest PnL you hid from your partner?', 'none'),
        ('TRUTH', 'DEGEN', 'SOCIAL', 'EASY',  'Which of your friends holds the most questionable bags?', 'none'),
        ('TRUTH', 'DEGEN', 'SOCIAL', 'MEDIUM', 'Who in this chat would survive a bear market?', 'none'),
        ('TRUTH', 'DEGEN', 'SOCIAL', 'HARD',  'If you could rugged one person in your wallet without consequences, who?', 'none'),
        ('TRUTH', 'DEGEN', 'BOTH', 'MEDIUM', 'What is your actual average entry on your biggest bag? No lies.', 'none'),
        ('TRUTH', 'DEGEN', 'BOTH', 'HARD',  'How many different wallets do you use to hide your activity?', 'none'),

        -- BUILDER
        ('TRUTH', 'BUILDER', 'SOLO', 'EASY',  'What was your first line of code ever?', 'none'),
        ('TRUTH', 'BUILDER', 'SOLO', 'EASY',  'Have you ever deployed to mainnet on a Friday?', 'none'),
        ('TRUTH', 'BUILDER', 'SOLO', 'MEDIUM', 'What is the worst production bug you have ever caused?', 'none'),
        ('TRUTH', 'BUILDER', 'SOLO', 'MEDIUM', 'Have you ever copied code from a closed-source repo?', 'none'),
        ('TRUTH', 'BUILDER', 'SOLO', 'HARD',  'What project did you quit building because you lost interest?', 'none'),
        ('TRUTH', 'BUILDER', 'SOCIAL', 'EASY',  'Which builder in this ecosystem overpromises the most?', 'none'),
        ('TRUTH', 'BUILDER', 'SOCIAL', 'MEDIUM', 'Who is the most underrated dev you follow?', 'none'),
        ('TRUTH', 'BUILDER', 'SOCIAL', 'HARD',  'Which well-known project has the worst codebase you have seen?', 'none'),
        ('TRUTH', 'BUILDER', 'BOTH', 'MEDIUM', 'Have you ever forked a project and called it your own?', 'none'),
        ('TRUTH', 'BUILDER', 'BOTH', 'HARD',  'What is your biggest regret in web3 building?', 'none'),

        -- SOCIAL
        ('TRUTH', 'SOCIAL', 'SOLO', 'EASY',  'How many hours a day do you actually spend replying to casts?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOLO', 'EASY',  'What is the most embarrassing NFT in your wallet?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOLO', 'MEDIUM', 'Who is your crypto crush?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOLO', 'MEDIUM', 'Have you ever faked alpha to look cool?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOLO', 'HARD',  'What is the darkest thing you have seen in a group chat?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOCIAL', 'EASY',  'Who in this chat has the best aura?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOCIAL', 'MEDIUM', 'Which two people here would make the best collab?', 'none'),
        ('TRUTH', 'SOCIAL', 'SOCIAL', 'HARD',  'Who would you unfollow if you had to pick one?', 'none'),
        ('TRUTH', 'SOCIAL', 'BOTH', 'MEDIUM', 'Have you ever regretted a reply?', 'none'),
        ('TRUTH', 'SOCIAL', 'BOTH', 'HARD',  'What is an unpopular opinion you hold about this ecosystem?', 'none'),

        -- CHAOS
        ('TRUTH', 'CHAOS', 'SOLO', 'EASY',  'What is the weirdest thing you have done for an airdrop?', 'none'),
        ('TRUTH', 'CHAOS', 'SOLO', 'EASY',  'Have you ever DM''d a scammer just to waste their time?', 'none'),
        ('TRUTH', 'CHAOS', 'SOLO', 'MEDIUM', 'What is the worst financial advice you have given?', 'none'),
        ('TRUTH', 'CHAOS', 'SOLO', 'MEDIUM', 'Have you ever been in a "rug pull or legit" debate you lost?', 'none'),
        ('TRUTH', 'CHAOS', 'SOLO', 'HARD',  'If you could reset your wallet to zero and start over, would you?', 'none'),
        ('TRUTH', 'CHAOS', 'SOCIAL', 'EASY',  'Who here is most likely to get rich and disappear?', 'none'),
        ('TRUTH', 'CHAOS', 'SOCIAL', 'MEDIUM', 'Who is most likely to lose their seed phrase?', 'none'),
        ('TRUTH', 'CHAOS', 'SOCIAL', 'HARD',  'If you had to delete one person''s wallet forever, who?', 'none'),
        ('TRUTH', 'CHAOS', 'BOTH', 'MEDIUM', 'What conspiracy theory in crypto do you low-key believe?', 'none'),
        ('TRUTH', 'CHAOS', 'BOTH', 'HARD',  'What is the most unhinged thing you have witnessed in a Discord?', 'none'),

        -- ==================== DARE ====================

        -- DEGEN
        ('DARE', 'DEGEN', 'SOLO', 'EASY',  'Send 0.001 ETH to a random address from the last transaction in your history.', 'transfer'),
        ('DARE', 'DEGEN', 'SOLO', 'EASY',  'Buy a memecoin and post about it.', 'swap'),
        ('DARE', 'DEGEN', 'SOLO', 'MEDIUM', 'Swap your smallest bag into a token you know nothing about.', 'swap'),
        ('DARE', 'DEGEN', 'SOLO', 'MEDIUM', 'Post your most embarrassing trade with full context.', 'cast'),
        ('DARE', 'DEGEN', 'SOLO', 'HARD',  'Bridge your entire ETH balance to a chain you have never used before.', 'swap'),
        ('DARE', 'DEGEN', 'SOCIAL', 'EASY',  'Challenge a friend to a "best degen trade" duel.', 'cast'),
        ('DARE', 'DEGEN', 'SOCIAL', 'MEDIUM', 'Start a poll asking who has the worst portfolio.', 'cast'),
        ('DARE', 'DEGEN', 'SOCIAL', 'HARD',  'Convin…3875 tokens truncated…', 'cast'),

        -- BUILDER
        ('DARE', 'BUILDER', 'SOLO', 'EASY',  'Deploy a "Hello World" contract on testnet today.', 'cast'),
        ('DARE', 'BUILDER', 'SOLO', 'EASY',  'Review someone else''s code on Warpcast.', 'cast'),
        ('DARE', 'BUILDER', 'SOLO', 'MEDIUM', 'Write a thread explaining a concept you just learned.', 'cast'),
        ('DARE', 'BUILDER', 'SOLO', 'MEDIUM', 'Refactor a function you wrote a year ago. Post the diff.', 'cast'),
        ('DARE', 'BUILDER', 'SOLO', 'HARD',  'Ship a feature in public without testing first. No revert.', 'cast'),
        ('DARE', 'BUILDER', 'SOCIAL', 'EASY',  'Tag a builder and publicly appreciate their work.', 'cast'),
        ('DARE', 'BUILDER', 'SOCIAL', 'MEDIUM', 'Pair program with someone you haven''t worked with before.', 'cast'),
        ('DARE', 'BUILDER', 'SOCIAL', 'HARD',  'Do a live code review on a public space.', 'cast'),
        ('DARE', 'BUILDER', 'BOTH', 'EASY',  'Share your favorite degen story in a cast.', 'cast'),
        ('DARE', 'BUILDER', 'BOTH', 'MEDIUM', 'Post a screenshot of your most embarrassing trade.', 'cast'),

        -- SOCIAL
        ('DARE', 'SOCIAL', 'SOLO', 'EASY',  'Send a nice DM to someone you look up to.', 'cast'),
        ('DARE', 'SOCIAL', 'SOLO', 'EASY',  'Post an unpopular opinion about a hyped project.', 'cast'),
        ('DARE', 'SOCIAL', 'SOLO', 'MEDIUM', 'Reply to 10 casts from people you don''t follow.', 'cast'),
        ('DARE', 'SOCIAL', 'SOLO', 'MEDIUM', 'Share your screen during a voice chat unannounced.', 'cast'),
        ('DARE', 'SOCIAL', 'SOLO', 'HARD',  'Post a thread about your biggest failure in web3.', 'cast'),
        ('DARE', 'SOCIAL', 'SOCIAL', 'EASY',  'Tag a friend and ask them a deep question.', 'cast'),
        ('DARE', 'SOCIAL', 'SOCIAL', 'MEDIUM', 'Start a channel and get 5 people to join within an hour.', 'cast'),
        ('DARE', 'SOCIAL', 'SOCIAL', 'HARD',  'Host a Twitter/X space about a controversial topic.', 'cast'),
        ('DARE', 'SOCIAL', 'BOTH', 'EASY',  'Share your favorite degen story in a cast.', 'cast'),
        ('DARE', 'SOCIAL', 'BOTH', 'MEDIUM', 'Post a screenshot of your most embarrassing trade.', 'cast'),

        -- CHAOS
        ('DARE', 'CHAOS', 'SOLO', 'EASY',  'Send 0.0001 ETH to a random famous person on ENS.', 'transfer'),
        ('DARE', 'CHAOS', 'SOLO', 'EASY',  'Mint the BareIt Coward NFT if you are scared.', 'mint'),
        ('DARE', 'CHAOS', 'SOLO', 'MEDIUM', 'Post your seed phrase (just kidding — but post your worst trade).', 'cast'),
        ('DARE', 'CHAOS', 'SOLO', 'MEDIUM', 'Buy a token with less than 10 holders and post about it.', 'swap'),
        ('DARE', 'CHAOS', 'SOLO', 'HARD',  'Send ETH to a wallet you no longer have access to.', 'transfer'),
        ('DARE', 'CHAOS', 'SOCIAL', 'EASY',  'Challenge a stranger to a duel of dares.', 'cast'),
        ('DARE', 'CHAOS', 'SOCIAL', 'MEDIUM', 'Start a rumor about yourself and see how far it spreads.', 'cast'),
        ('DARE', 'CHAOS', 'SOCIAL', 'HARD',  'Dox yourself (just your wallet identity) in a public thread.', 'cast'),
        ('DARE', 'CHAOS', 'BOTH', 'EASY',  'Use a brand new wallet for 24 hours. Post your journey.', 'cast'),
        ('DARE', 'CHAOS', 'BOTH', 'MEDIUM', 'Swap your entire ETH balance to a random token for 1 hour.', 'swap');

    END IF;
END;
$$;

COMMIT;
