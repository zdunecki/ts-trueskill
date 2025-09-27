import { describe, expect, it } from "vitest";
import { Rating, rate, rate_1vs1, winProbability } from "./src/index.js";

// Color codes for better readability
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  dim: "\x1b[2m",
  red: "\x1b[31m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
  magenta: "\x1b[35m",
  cyan: "\x1b[36m",
  white: "\x1b[37m",
  bgRed: "\x1b[41m",
  bgGreen: "\x1b[42m",
  bgYellow: "\x1b[43m",
  bgBlue: "\x1b[44m",
  bgMagenta: "\x1b[45m",
  bgCyan: "\x1b[46m",
};

const log = {
  info: (msg: string) => console.log(`  ${colors.cyan}ℹ ${msg}${colors.reset}`),
  success: (msg: string) =>
    console.log(`  ${colors.green}✓ ${msg}${colors.reset}`),
  warning: (msg: string) =>
    console.log(`  ${colors.yellow}⚠ ${msg}${colors.reset}`),
  error: (msg: string) => console.log(`  ${colors.red}✗ ${msg}${colors.reset}`),
  highlight: (msg: string) =>
    console.log(`  ${colors.bright}${colors.magenta}${msg}${colors.reset}`),
  section: (msg: string) =>
    console.log(`\n${colors.bgBlue}${colors.white} ${msg} ${colors.reset}\n`),
  rating: (player: string, rating: Rating) =>
    console.log(
      `    ${colors.blue}${player}: ${colors.green}${rating.toString()}${
        colors.reset
      }`
    ),
  change: (msg: string, value: number, isPositive?: boolean) => {
    const color =
      isPositive === undefined
        ? colors.white
        : isPositive
        ? colors.green
        : colors.red;
    const sign = value >= 0 ? "+" : "";
    console.log(
      `    ${colors.dim}${msg}: ${color}${sign}${value.toFixed(3)}${
        colors.reset
      }`
    );
  },
  spacer: () => console.log("\n"),
  divider: () =>
    console.log(`\n${colors.dim}${"─".repeat(60)}${colors.reset}\n`),
  blank: () => console.log("\n"),
};

describe("TrueSkill Examples", () => {
  describe("New Player Ranking - Starting from Scratch", () => {
    it("should show how new players start with default ratings", () => {
      // All new players start with the same default rating
      const newPlayer1 = new Rating();
      const newPlayer2 = new Rating();
      const newPlayer3 = new Rating();

      log.section("🎮 NEW PLAYERS STARTING RATINGS");
      log.info("All new players start with identical default ratings");
      log.spacer();
      log.rating("Player 1", newPlayer1);
      log.rating("Player 2", newPlayer2);
      log.rating("Player 3", newPlayer3);
      log.spacer();
      log.divider();

      // All should have the same default values
      expect(newPlayer1.mu).toBe(25.0);
      expect(newPlayer1.sigma).toBeCloseTo(8.333, 2);
      expect(newPlayer2.mu).toBe(25.0);
      expect(newPlayer2.sigma).toBeCloseTo(8.333, 2);
      expect(newPlayer3.mu).toBe(25.0);
      expect(newPlayer3.sigma).toBeCloseTo(8.333, 2);
    });

    it("should demonstrate ranking changes after first game", () => {
      const player1 = new Rating();
      const player2 = new Rating();

      log.section("⚔️ FIRST GAME - RANKING CHANGES");
      log.info("Before first game:");
      log.spacer();
      log.rating("Player 1", player1);
      log.rating("Player 2", player2);
      log.spacer();

      // Player 1 wins the first game
      const [winner, loser] = rate_1vs1(player1, player2);

      log.success("After Player 1 wins:");
      log.spacer();
      log.rating("Winner (Player 1)", winner);
      log.rating("Loser (Player 2)", loser);
      log.spacer();

      const winnerGain = winner.mu - player1.mu;
      const loserLoss = loser.mu - player2.mu;
      log.change("Winner rating gain", winnerGain, true);
      log.change("Loser rating loss", loserLoss, false);
      log.spacer();
      log.divider();

      // Winner should have higher mu (skill estimate)
      expect(winner.mu).toBeGreaterThan(loser.mu);
      // Both should have reduced uncertainty (sigma)
      expect(winner.sigma).toBeLessThan(player1.sigma);
      expect(loser.sigma).toBeLessThan(player2.sigma);
    });
  });

  describe("Winning Against Low-Ranked Player", () => {
    it("should show minimal rating gain when beating a low-ranked player", () => {
      // Create a high-skilled player
      const highRankedPlayer = new Rating(40, 4); // High mu, low sigma (confident in skill)

      // Create a low-skilled player
      const lowRankedPlayer = new Rating(15, 6); // Low mu, higher sigma (uncertain)

      log.section("🏆 HIGH vs LOW RANKED PLAYER");
      log.info("Before match (High vs Low):");
      log.spacer();
      log.rating("High-ranked", highRankedPlayer);
      log.rating("Low-ranked", lowRankedPlayer);
      log.spacer();

      // Calculate win probability before the match
      const winProb = winProbability([highRankedPlayer], [lowRankedPlayer]);
      log.highlight(
        `Win probability for high-ranked player: ${(winProb * 100).toFixed(1)}%`
      );
      log.spacer();

      // High-ranked player wins (expected outcome)
      const [winner, loser] = rate_1vs1(highRankedPlayer, lowRankedPlayer);

      log.success("After high-ranked player wins:");
      log.spacer();
      log.rating("Winner", winner);
      log.rating("Loser", loser);
      log.spacer();

      // Winner should gain very little rating
      const ratingGain = winner.mu - highRankedPlayer.mu;
      const ratingLoss = loser.mu - lowRankedPlayer.mu;
      log.change("Rating gain for winner", ratingGain, true);
      log.change("Rating loss for loser", ratingLoss, false);
      log.spacer();
      log.divider();

      expect(ratingGain).toBeLessThan(1.0); // Small gain expected
      expect(winner.mu).toBeGreaterThan(highRankedPlayer.mu);
      expect(loser.mu).toBeLessThan(lowRankedPlayer.mu);
    });
  });

  describe("Winning Against High-Ranked Player (Upset)", () => {
    it("should show significant rating gain when beating a high-ranked player", () => {
      // Create a low-skilled player
      const lowRankedPlayer = new Rating(15, 6);

      // Create a high-skilled player
      const highRankedPlayer = new Rating(40, 4);

      log.section("🚨 UPSET! LOW vs HIGH RANKED PLAYER");
      log.warning("Before match (Low vs High - UPSET):");
      log.spacer();
      log.rating("Low-ranked", lowRankedPlayer);
      log.rating("High-ranked", highRankedPlayer);
      log.spacer();

      // Calculate win probability before the match
      const winProb = winProbability([lowRankedPlayer], [highRankedPlayer]);
      log.highlight(
        `Win probability for low-ranked player: ${(winProb * 100).toFixed(1)}%`
      );
      log.spacer();

      // Low-ranked player wins (upset!)
      const [winner, loser] = rate_1vs1(lowRankedPlayer, highRankedPlayer);

      log.success("🎉 After low-ranked player wins (UPSET):");
      log.spacer();
      log.rating("Winner", winner);
      log.rating("Loser", loser);
      log.spacer();

      // Winner should gain significant rating
      const ratingGain = winner.mu - lowRankedPlayer.mu;
      const ratingLoss = loser.mu - highRankedPlayer.mu;

      log.change("Rating gain for winner", ratingGain, true);
      log.change("Rating loss for loser", ratingLoss, false);
      log.spacer();
      log.divider();

      expect(ratingGain).toBeGreaterThan(5.0); // Significant gain expected
      expect(ratingLoss).toBeLessThan(-2.0); // Significant loss for loser
    });
  });

  describe("Multiple Games Scenario", () => {
    it("should demonstrate rating evolution over multiple games", () => {
      let player1 = new Rating();
      let player2 = new Rating();

      log.section("🎮 MULTIPLE GAMES SCENARIO");
      log.info("Initial ratings:");
      log.spacer();
      log.rating("Player 1", player1);
      log.rating("Player 2", player2);
      log.spacer();

      // Game 1: Player 1 wins
      const initialPlayer1 = player1;
      const initialPlayer2 = player2;
      [player1, player2] = rate_1vs1(player1, player2);
      log.success("After Game 1 (Player 1 wins):");
      log.spacer();
      log.rating("Player 1", player1);
      log.rating("Player 2", player2);
      log.spacer();
      const game1Change1 = player1.mu - initialPlayer1.mu;
      const game1Change2 = player2.mu - initialPlayer2.mu;
      log.change("Player 1 rating change", game1Change1, true);
      log.change("Player 2 rating change", game1Change2, false);
      log.spacer();

      // Game 2: Player 2 wins (upset)
      const beforeGame2Player1 = player1;
      const beforeGame2Player2 = player2;
      [player2, player1] = rate_1vs1(player2, player1);
      log.warning("After Game 2 (Player 2 wins - upset):");
      log.spacer();
      log.rating("Player 1", player1);
      log.rating("Player 2", player2);
      log.spacer();
      const game2Change1 = player1.mu - beforeGame2Player1.mu;
      const game2Change2 = player2.mu - beforeGame2Player2.mu;
      log.change("Player 1 rating change", game2Change1, false);
      log.change("Player 2 rating change", game2Change2, true);
      log.spacer();

      // Game 3: Player 1 wins again
      const beforeGame3Player1 = player1;
      const beforeGame3Player2 = player2;
      [player1, player2] = rate_1vs1(player1, player2);
      log.success("After Game 3 (Player 1 wins):");
      log.spacer();
      log.rating("Player 1", player1);
      log.rating("Player 2", player2);
      log.spacer();
      const game3Change1 = player1.mu - beforeGame3Player1.mu;
      const game3Change2 = player2.mu - beforeGame3Player2.mu;
      log.change("Player 1 rating change", game3Change1, true);
      log.change("Player 2 rating change", game3Change2, false);
      log.spacer();
      log.divider();

      // Both players should have reduced uncertainty
      expect(player1.sigma).toBeLessThan(8.333);
      expect(player2.sigma).toBeLessThan(8.333);
    });
  });

  describe("Team vs Team Scenarios", () => {
    it("should demonstrate team rankings", () => {
      // Create two teams
      const team1 = [new Rating(30, 5), new Rating(25, 6)]; // Stronger team
      const team2 = [new Rating(20, 7), new Rating(18, 8)]; // Weaker team

      log.section("👥 TEAM vs TEAM SCENARIO");
      log.info("Team 1 (stronger):");
      log.spacer();
      team1.forEach((player, i) => log.rating(`  Player ${i + 1}`, player));
      log.spacer();
      log.info("Team 2 (weaker):");
      log.spacer();
      team2.forEach((player, i) => log.rating(`  Player ${i + 1}`, player));
      log.spacer();

      // Team 1 wins
      const [winningTeam, losingTeam] = rate([team1, team2]);

      log.success("After Team 1 wins:");
      log.spacer();
      log.info("Winning Team:");
      log.spacer();
      winningTeam.forEach((player, i) =>
        log.rating(`  Player ${i + 1}`, player)
      );
      log.spacer();
      log.info("Losing Team:");
      log.spacer();
      losingTeam.forEach((player, i) =>
        log.rating(`  Player ${i + 1}`, player)
      );
      log.spacer();

      // Show rating changes for each player
      log.info("Rating Changes:");
      log.spacer();
      winningTeam.forEach((player, i) => {
        const change = player.mu - team1[i].mu;
        log.change(`Winning Team Player ${i + 1}`, change, true);
      });
      losingTeam.forEach((player, i) => {
        const change = player.mu - team2[i].mu;
        log.change(`Losing Team Player ${i + 1}`, change, false);
      });
      log.spacer();
      log.divider();

      // Winners should have higher ratings
      winningTeam.forEach((player, i) => {
        expect(player.mu).toBeGreaterThan(team1[i].mu);
      });

      // Losers should have lower ratings
      losingTeam.forEach((player, i) => {
        expect(player.mu).toBeLessThan(team2[i].mu);
      });
    });
  });

  describe("Draw Scenarios", () => {
    it("should show how draws affect ratings", () => {
      const player1 = new Rating(30, 5);
      const player2 = new Rating(25, 6);

      log.section("🤝 DRAW SCENARIO");
      log.info("Before draw:");
      log.spacer();
      log.rating("Player 1", player1);
      log.rating("Player 2", player2);
      log.spacer();

      // Simulate a draw (both players get rank 0)
      const [result1, result2] = rate_1vs1(player1, player2, 0); // 0 means draw

      log.warning("After draw:");
      log.spacer();
      log.rating("Player 1", result1);
      log.rating("Player 2", result2);
      log.spacer();

      // In a draw, both players should have similar changes
      const change1 = result1.mu - player1.mu;
      const change2 = result2.mu - player2.mu;

      log.change("Rating change for Player 1", change1, change1 >= 0);
      log.change("Rating change for Player 2", change2, change2 >= 0);
      log.spacer();
      log.divider();

      // Both should have reduced uncertainty
      expect(result1.sigma).toBeLessThan(player1.sigma);
      expect(result2.sigma).toBeLessThan(player2.sigma);
    });
  });
});
