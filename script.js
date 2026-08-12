/* ilysm club config */

const CLUB_ID = "group-3a126cf2f8fe15b2aeaf247905df1e56";

const API_BASE = "https://api.chess.com/pub";

const CLUB_API = `${API_BASE}/club/${CLUB_ID}`;
const MEMBERS_API = `${CLUB_API}/members`;
const MATCHES_API = `${CLUB_API}/matches`;

const CLUB_HERO_IMAGE = "https://images.chesscomfiles.com/uploads/v1/images_users/tiny_mce/Better_Than_Before/phpildrc60td3ru0ffiRj8.jpg";


/* dom helpers */

const $ = (selector) => document.querySelector(selector);


/* api helper */

async function fetchJSON(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }

    return response.json();
}


/* club profile */

async function loadClub() {
    try {
        const club = await fetchJSON(CLUB_API);

        const clubIcon = $("#clubIcon");
        const memberCount = $("#memberCount");
        const clubAge = $("#clubAge");
        const clubHero = $("#clubHero");

        /* set club icon */

        if (club.icon && clubIcon) {
            clubIcon.src = club.icon;
        }

        /* set hero image */

        if (CLUB_HERO_IMAGE && clubHero) {
            clubHero.src = CLUB_HERO_IMAGE;
        }

        /* set member count */

        if (typeof club.members_count === "number") {
            memberCount.textContent =
                club.members_count.toLocaleString();
        }

        /* set club age */

        if (club.created) {
            clubAge.textContent = getClubAge(club.created);
        }

    } catch (error) {
        console.error("could not load club:", error);

        $("#memberCount").textContent = "—";
        $("#clubAge").textContent = "—";
    }
}


/* club age */

function getClubAge(timestamp) {
    const created = new Date(timestamp * 1000);
    const now = new Date();

    let years = now.getFullYear() - created.getFullYear();
    let months = now.getMonth() - created.getMonth();

    if (now.getDate() < created.getDate()) {
        months--;
    }

    if (months < 0) {
        years--;
        months += 12;
    }

    if (years > 0 && months > 0) {
        return `${years}y ${months}m`;
    }

    if (years > 0) {
        return `${years}y`;
    }

    if (months > 0) {
        return `${months}m`;
    }

    return "new";
}


/* get club members */

async function loadMembers() {
    try {
        const data = await fetchJSON(MEMBERS_API);

        const members = [
            ...(data.weekly || []),
            ...(data.monthly || []),
            ...(data.all_time || [])
        ];

        /* remove duplicates */

        const uniqueMembers = [
            ...new Map(
                members.map(member => [
                    member.username.toLowerCase(),
                    member
                ])
            ).values()
        ];

        /* newest first */

        uniqueMembers.sort(
            (a, b) => b.joined - a.joined
        );

        /* save for randomizer */

        window.ilysmMembers = uniqueMembers;

        /* show newest three */

        await renderNewestMembers(
            uniqueMembers.slice(0, 3)
        );

        /* choose initial random member */

        if (uniqueMembers.length > 0) {
            showRandomMember(uniqueMembers);
        }

    } catch (error) {
        console.error("could not load members:", error);

        renderMemberError();
    }
}


/* player profile */

async function getPlayer(username) {
    try {
        return await fetchJSON(
            `${API_BASE}/player/${encodeURIComponent(username)}`
        );
    } catch (error) {
        console.error(
            `could not load player ${username}:`,
            error
        );

        return {
            username,
            url: `https://www.chess.com/member/${encodeURIComponent(username)}`,
            avatar: ""
        };
    }
}


/* newest members */

async function renderNewestMembers(members) {
    const container = $("#newestMembers");

    if (!container) {
        return;
    }

    container.innerHTML = "";

    /* load one profile at a time */

    for (const member of members) {

        const profile = await getPlayer(
            member.username
        );

        const article = document.createElement("article");

        article.className = "member";

        const avatar = document.createElement("img");

        avatar.className = "member-avatar";
        avatar.alt = `${member.username} avatar`;
        avatar.src = profile.avatar || getFallbackAvatar();

        const info = document.createElement("div");

        info.className = "member-info";

        const name = document.createElement("p");

        name.className = "member-name";
        name.textContent = profile.username || member.username;

        const time = document.createElement("p");

        time.className = "member-time";
        time.textContent = formatJoined(member.joined);

        info.appendChild(name);
        info.appendChild(time);

        article.appendChild(avatar);
        article.appendChild(info);

        container.appendChild(article);
    }
}


/* random member */

async function showRandomMember(members) {
    if (!members || members.length === 0) {
        return;
    }

    const randomIndex =
        Math.floor(Math.random() * members.length);

    const member = members[randomIndex];

    const nameElement = $("#randomMemberName");
    const avatarElement = $("#randomMemberAvatar");
    const profileElement = $("#randomMemberProfile");

    if (!nameElement) {
        return;
    }

    nameElement.textContent = "loading…";

    const profile = await getPlayer(
        member.username
    );

    nameElement.textContent =
        profile.username || member.username;

    if (avatarElement) {
        avatarElement.src =
            profile.avatar || getFallbackAvatar();

        avatarElement.alt =
            `${profile.username || member.username} avatar`;
    }

    if (profileElement) {
        profileElement.href =
            profile.url ||
            `https://www.chess.com/member/${encodeURIComponent(
                member.username
            )}`;
    }
}


/* random button */

function setupRandomizer() {
    const button = $("#randomMemberButton");

    if (!button) {
        return;
    }

    button.addEventListener("click", () => {

        const members = window.ilysmMembers || [];

        if (members.length === 0) {
            return;
        }

        button.disabled = true;

        showRandomMember(members)
            .finally(() => {
                button.disabled = false;
            });
    });
}


/* joined time */

function formatJoined(timestamp) {
    if (!timestamp) {
        return "member";
    }

    const joined = new Date(timestamp * 1000);
    const now = new Date();

    const difference =
        Math.max(
            0,
            now.getTime() - joined.getTime()
        );

    const minutes =
        Math.floor(difference / 60000);

    const hours =
        Math.floor(minutes / 60);

    const days =
        Math.floor(hours / 24);

    if (days > 0) {
        return `${days}d ago`;
    }

    if (hours > 0) {
        return `${hours}h ago`;
    }

    if (minutes > 0) {
        return `${minutes}m ago`;
    }

    return "just now";
}


/* fallback avatar */

function getFallbackAvatar() {
    return "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(`
            <svg
                xmlns="http://www.w3.org/2000/svg"
                width="200"
                height="200"
                viewBox="0 0 200 200"
            >
                <rect
                    width="200"
                    height="200"
                    fill="#182337"
                />

                <circle
                    cx="100"
                    cy="78"
                    r="38"
                    fill="#65748c"
                />

                <path
                    d="M35 190
                       C40 140 65 120 100 120
                       C135 120 160 140 165 190Z"
                    fill="#65748c"
                />

                <circle
                    cx="100"
                    cy="100"
                    r="88"
                    fill="none"
                    stroke="#55e3eb"
                    stroke-width="5"
                    opacity=".35"
                />
            </svg>
        `);
}


/* member loading error */

function renderMemberError() {
    const container = $("#newestMembers");

    if (!container) {
        return;
    }

    container.innerHTML = `
        <article class="member">
            <div class="member-info">
                <p class="member-name">
                    members unavailable
                </p>

                <p class="member-time">
                    try again later
                </p>
            </div>
        </article>
    `;
}


/* club match record */

async function loadMatches() {
    try {
        const data = await fetchJSON(MATCHES_API);

        const finished = Array.isArray(data.finished)
            ? data.finished
            : [];

        const inProgress = Array.isArray(data.in_progress)
            ? data.in_progress
            : [];

        const registered = Array.isArray(data.registered)
            ? data.registered
            : [];

        const wins = finished.filter(
            match => match.result === "win"
        ).length;

        const losses = finished.filter(
            match => match.result === "loss"
        ).length;

        const draws = finished.filter(
            match => match.result === "draw"
        ).length;

        const total = finished.length;

        const winRate = total > 0
            ? Math.round((wins / total) * 100)
            : 0;

        /* update record */

        const winsElement = $("#matchWins");
        const drawsElement = $("#matchDraws");
        const lossesElement = $("#matchLosses");
        const totalElement = $("#matchTotal");
        const winRateElement = $("#matchWinRate");
        const progressElement = $("#matchProgress");

        if (winsElement) {
            winsElement.textContent = wins;
        }

        if (drawsElement) {
            drawsElement.textContent = draws;
        }

        if (lossesElement) {
            lossesElement.textContent = losses;
        }

        if (totalElement) {
            totalElement.textContent = total;
        }

        if (winRateElement) {
            winRateElement.textContent = `${winRate}%`;
        }

        if (progressElement) {
            progressElement.style.width = `${winRate}%`;
        }

        /* update status */

        const statusElement = $("#matchRecordStatus");

        if (statusElement) {
            if (inProgress.length > 0) {
                statusElement.textContent =
                    `${inProgress.length} live`;
            } else if (registered.length > 0) {
                statusElement.textContent =
                    `${registered.length} upcoming`;
            } else if (total > 0) {
                statusElement.textContent =
                    `${total} finished`;
            } else {
                statusElement.textContent =
                    "No matches";
            }
        }

        /* latest finished match */

        const latestFinished = [...finished]
            .sort(
                (a, b) =>
                    (b.start_time || 0) -
                    (a.start_time || 0)
            )[0];

        /* use in-progress match if it is newer */

        const latestInProgress = [...inProgress]
            .sort(
                (a, b) =>
                    (b.start_time || 0) -
                    (a.start_time || 0)
            )[0];

        let latestMatch = latestFinished;

        if (
            latestInProgress &&
            (
                !latestMatch ||
                (latestInProgress.start_time || 0) >
                (latestMatch.start_time || 0)
            )
        ) {
            latestMatch = latestInProgress;
        }

        if (!latestMatch) {
            renderNoMatches();
            return;
        }

        await renderLatestMatch(latestMatch);

    } catch (error) {
        console.error(
            "could not load club matches:",
            error
        );

        renderMatchError();
    }
}


/* latest match */

async function renderLatestMatch(match) {
    const nameElement = $("#latestMatchName");
    const opponentElement = $("#latestMatchOpponent");
    const resultElement = $("#latestMatchResult");
    const dateElement = $("#latestMatchDate");

    if (nameElement) {
        nameElement.textContent =
            match.name || "Club Match";
    }

    if (opponentElement) {
        opponentElement.textContent =
            "vs. loading…";
    }

    if (resultElement) {
        if (match.result) {
            resultElement.textContent =
                formatMatchResult(match.result);

            resultElement.dataset.result =
                match.result;

            applyMatchResultColor(
                resultElement,
                match.result
            );
        } else {
            resultElement.textContent =
                "LIVE";

            resultElement.dataset.result =
                "in_progress";

            applyMatchResultColor(
                resultElement,
                "in_progress"
            );
        }
    }

    if (dateElement) {
        dateElement.textContent =
            formatMatchDate(match.start_time);
    }

    /* get opponent */

    const opponentName =
        await getOpponentName(match.opponent);

    if (opponentElement) {
        opponentElement.textContent =
            `vs. ${opponentName}`;
    }
}


/* opponent club */

async function getOpponentName(opponentURL) {
    if (!opponentURL) {
        return "Unknown club";
    }

    try {
        const opponent = await fetchJSON(opponentURL);

        if (opponent.name) {
            return opponent.name;
        }
    } catch (error) {
        console.error(
            "could not load opponent:",
            error
        );
    }

    return prettifyClubName(
        opponentURL
            .split("/")
            .filter(Boolean)
            .pop()
    );
}


/* opponent name fallback */

function prettifyClubName(slug) {
    if (!slug) {
        return "Unknown club";
    }

    return decodeURIComponent(slug)
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}


/* match result */

function formatMatchResult(result) {
    if (result === "win") {
        return "WIN";
    }

    if (result === "loss") {
        return "LOSS";
    }

    if (result === "draw") {
        return "DRAW";
    }

    return "—";
}


/* match result colors */

function applyMatchResultColor(element, result) {
    element.style.background = "";
    element.style.borderColor = "";
    element.style.color = "";

    if (result === "win") {
        element.style.background =
            "rgba(73, 220, 126, 0.10)";

        element.style.borderColor =
            "rgba(73, 220, 126, 0.18)";

        element.style.color =
            "#49dc7e";

        return;
    }

    if (result === "loss") {
        element.style.background =
            "rgba(240, 94, 101, 0.10)";

        element.style.borderColor =
            "rgba(240, 94, 101, 0.18)";

        element.style.color =
            "#f05e65";

        return;
    }

    if (result === "draw") {
        element.style.background =
            "rgba(160, 172, 192, 0.10)";

        element.style.borderColor =
            "rgba(160, 172, 192, 0.18)";

        element.style.color =
            "#a0acc0";

        return;
    }

    element.style.background =
        "rgba(84, 231, 242, 0.08)";

    element.style.borderColor =
        "rgba(84, 231, 242, 0.15)";

    element.style.color =
        "#65e5ee";
}


/* match date */

function formatMatchDate(timestamp) {
    if (!timestamp) {
        return "date unavailable";
    }

    const date = new Date(timestamp * 1000);

    return date.toLocaleDateString(
        undefined,
        {
            month: "short",
            day: "numeric",
            year: "numeric"
        }
    );
}


/* no matches */

function renderNoMatches() {
    const nameElement = $("#latestMatchName");
    const opponentElement = $("#latestMatchOpponent");
    const resultElement = $("#latestMatchResult");
    const dateElement = $("#latestMatchDate");

    if (nameElement) {
        nameElement.textContent =
            "No club matches yet";
    }

    if (opponentElement) {
        opponentElement.textContent =
            "—";
    }

    if (resultElement) {
        resultElement.textContent =
            "—";

        applyMatchResultColor(
            resultElement,
            "none"
        );
    }

    if (dateElement) {
        dateElement.textContent =
            "—";
    }
}


/* match loading error */

function renderMatchError() {
    const winsElement = $("#matchWins");
    const drawsElement = $("#matchDraws");
    const lossesElement = $("#matchLosses");
    const totalElement = $("#matchTotal");
    const winRateElement = $("#matchWinRate");
    const progressElement = $("#matchProgress");
    const statusElement = $("#matchRecordStatus");

    if (winsElement) {
        winsElement.textContent = "—";
    }

    if (drawsElement) {
        drawsElement.textContent = "—";
    }

    if (lossesElement) {
        lossesElement.textContent = "—";
    }

    if (totalElement) {
        totalElement.textContent = "—";
    }

    if (winRateElement) {
        winRateElement.textContent = "—";
    }

    if (progressElement) {
        progressElement.style.width = "0%";
    }

    if (statusElement) {
        statusElement.textContent =
            "Unavailable";
    }

    renderNoMatches();
}


/* start */

async function init() {
    setupRandomizer();

    await Promise.all([
        loadClub(),
        loadMembers(),
        loadMatches()
    ]);
}

init();