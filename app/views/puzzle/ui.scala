package views.puzzle
import play.api.libs.json.Json

import lila.app.UiEnv.{ *, given }
import lila.puzzle.DailyPuzzle

lazy val bits = lila.puzzle.ui.PuzzleBits(helpers)
lazy val ui =
  lila.puzzle.ui
    .PuzzleUi(helpers, bits)(views.analyse.ui.bits.cspExternalEngine, analyseEndpoints.externalEngine)

def embedPuzzle(puzzle: lila.puzzle.Puzzle)(using ctx: EmbedContext) =
  val opts = Json.obj(
    "fen" -> puzzle.fenAfterInitialMove.value,
    "lastMove" -> puzzle.line.head.uci,
    "solution" -> puzzle.line.tail.map(_.uci),
    "success" -> trans.puzzle.puzzleSuccess.txt(),
    "retry" -> trans.puzzle.notTheMove.txt(),
    "continue" -> trans.puzzle.keepGoing.txt()
  )
  views.base.embed.minimal(
    title = s"lichess.org chess puzzle #${puzzle.id.value}",
    cssKeys = List("bits.puzzle.embed"),
    modules = esmInitObj("site.trainingEmbed", opts)
  )(
    div(cls := "main-board is2d")(chessgroundBoard),
    div(cls := "feedback")(
      span(attr("role") := "status")(puzzle.color.fold(trans.site.whitePlays(), trans.site.blackPlays())),
      a(href := routes.Puzzle.show(puzzle.id.value), targetBlank)(s"lichess.org #${puzzle.id.value}")
    ),
    div(cls := "promotion", attr("hidden") := true)(
      button(value := "q")(trans.nvui.queen()),
      button(value := "r")(trans.nvui.rook()),
      button(value := "b")(trans.nvui.bishop()),
      button(value := "n")(trans.nvui.knight())
    )
  )

def embed(daily: DailyPuzzle.WithHtml)(using config: EmbedContext) =
  views.base.embed.minimal(
    title = "lichess.org chess puzzle",
    cssKeys = List("bits.tv.embed"),
    modules = Esm("site.puzzleEmbed")
  )(
    bits.dailyLink(daily)(using config.translate)(
      targetBlank,
      id := "daily-puzzle",
      cls := "embedded"
    ),
    chessgroundTag
  )
