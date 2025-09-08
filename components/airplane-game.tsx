"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"

interface GameObject {
  x: number
  y: number
  width: number
  height: number
  speed: number
}

interface Player extends GameObject {
  health: number
}

interface Enemy extends GameObject {
  type: "basic" | "fast"
}

interface Bullet extends GameObject {
  isPlayerBullet: boolean
}

interface Explosion {
  x: number
  y: number
  frame: number
}

export default function AirplaneGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const gameLoopRef = useRef<number>()
  const keysRef = useRef<Set<string>>(new Set())

  const [gameState, setGameState] = useState<"menu" | "playing" | "gameOver">("menu")
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(0)

  // Game objects
  const playerRef = useRef<Player>({
    x: 400,
    y: 500,
    width: 40,
    height: 30,
    speed: 5,
    health: 3,
  })

  const enemiesRef = useRef<Enemy[]>([])
  const bulletsRef = useRef<Bullet[]>([])
  const explosionsRef = useRef<Explosion[]>([])
  const lastEnemySpawnRef = useRef(0)
  const gameTimeRef = useRef(0)

  // Initialize game
  const initGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    playerRef.current = {
      x: canvas.width / 2 - 20,
      y: canvas.height - 80,
      width: 40,
      height: 30,
      speed: 5,
      health: 3,
    }

    enemiesRef.current = []
    bulletsRef.current = []
    explosionsRef.current = []
    lastEnemySpawnRef.current = 0
    gameTimeRef.current = 0
    setScore(0)
  }, [])

  // Collision detection
  const checkCollision = (obj1: GameObject, obj2: GameObject): boolean => {
    return (
      obj1.x < obj2.x + obj2.width &&
      obj1.x + obj1.width > obj2.x &&
      obj1.y < obj2.y + obj2.height &&
      obj1.y + obj1.height > obj2.y
    )
  }

  // Spawn enemies
  const spawnEnemy = (canvas: HTMLCanvasElement) => {
    const now = Date.now()
    const spawnRate = Math.max(800 - Math.floor(gameTimeRef.current / 10000) * 100, 300)

    if (now - lastEnemySpawnRef.current > spawnRate) {
      const enemyType = Math.random() < 0.7 ? "basic" : "fast"
      const enemy: Enemy = {
        x: Math.random() * (canvas.width - 30),
        y: -30,
        width: 30,
        height: 25,
        speed: enemyType === "fast" ? 3 : 1.5,
        type: enemyType,
      }
      enemiesRef.current.push(enemy)
      lastEnemySpawnRef.current = now
    }
  }

  // Game loop
  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return

    // Clear canvas
    ctx.fillStyle = "rgba(135, 206, 235, 0.3)"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    const player = playerRef.current
    const enemies = enemiesRef.current
    const bullets = bulletsRef.current
    const explosions = explosionsRef.current

    // Handle input
    if (keysRef.current.has("ArrowLeft") && player.x > 0) {
      player.x -= player.speed
    }
    if (keysRef.current.has("ArrowRight") && player.x < canvas.width - player.width) {
      player.x += player.speed
    }
    if (keysRef.current.has("ArrowUp") && player.y > 0) {
      player.y -= player.speed
    }
    if (keysRef.current.has("ArrowDown") && player.y < canvas.height - player.height) {
      player.y += player.speed
    }

    // Spawn enemies
    spawnEnemy(canvas)
    gameTimeRef.current += 16

    // Update bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i]
      if (bullet.isPlayerBullet) {
        bullet.y -= bullet.speed
        if (bullet.y < 0) {
          bullets.splice(i, 1)
        }
      }
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const enemy = enemies[i]
      enemy.y += enemy.speed

      if (enemy.y > canvas.height) {
        enemies.splice(i, 1)
        continue
      }

      // Check collision with player
      if (checkCollision(player, enemy)) {
        enemies.splice(i, 1)
        explosions.push({ x: enemy.x, y: enemy.y, frame: 0 })
        player.health--

        if (player.health <= 0) {
          setGameState("gameOver")
          if (score > highScore) {
            setHighScore(score)
          }
          return
        }
      }
    }

    // Check bullet-enemy collisions
    for (let i = bullets.length - 1; i >= 0; i--) {
      const bullet = bullets[i]
      if (!bullet.isPlayerBullet) continue

      for (let j = enemies.length - 1; j >= 0; j--) {
        const enemy = enemies[j]
        if (checkCollision(bullet, enemy)) {
          bullets.splice(i, 1)
          enemies.splice(j, 1)
          explosions.push({ x: enemy.x, y: enemy.y, frame: 0 })
          setScore((prev) => prev + (enemy.type === "fast" ? 20 : 10))
          break
        }
      }
    }

    // Update explosions
    for (let i = explosions.length - 1; i >= 0; i--) {
      explosions[i].frame++
      if (explosions[i].frame > 10) {
        explosions.splice(i, 1)
      }
    }

    // Draw player
    ctx.fillStyle = "#2563eb"
    ctx.fillRect(player.x, player.y, player.width, player.height)
    ctx.fillStyle = "#1d4ed8"
    ctx.fillRect(player.x + 5, player.y - 5, 30, 10)
    ctx.fillRect(player.x + 15, player.y + 25, 10, 8)

    // Draw enemies
    enemies.forEach((enemy) => {
      ctx.fillStyle = enemy.type === "fast" ? "#dc2626" : "#7c2d12"
      ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height)
      ctx.fillStyle = enemy.type === "fast" ? "#b91c1c" : "#92400e"
      ctx.fillRect(enemy.x + 5, enemy.y + 20, 20, 8)
    })

    // Draw bullets
    bullets.forEach((bullet) => {
      ctx.fillStyle = bullet.isPlayerBullet ? "#fbbf24" : "#ef4444"
      ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height)
    })

    // Draw explosions
    explosions.forEach((explosion) => {
      const size = 20 - explosion.frame * 2
      ctx.fillStyle = `rgba(255, ${165 - explosion.frame * 15}, 0, ${1 - explosion.frame / 10})`
      ctx.fillRect(explosion.x - size / 2, explosion.y - size / 2, size, size)
    })

    // Draw UI
    ctx.fillStyle = "#ffffff"
    ctx.font = "20px Arial"
    ctx.fillText(`Score: ${score}`, 10, 30)
    ctx.fillText(`Health: ${player.health}`, 10, 60)
    ctx.fillText(`High Score: ${highScore}`, canvas.width - 150, 30)

    if (gameState === "playing") {
      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }
  }, [gameState, score, highScore])

  // Handle keyboard input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code)

      if (e.code === "Space" && gameState === "playing") {
        e.preventDefault()
        const player = playerRef.current
        bulletsRef.current.push({
          x: player.x + player.width / 2 - 2,
          y: player.y,
          width: 4,
          height: 10,
          speed: 8,
          isPlayerBullet: true,
        })
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code)
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [gameState])

  // Start game
  const startGame = () => {
    initGame()
    setGameState("playing")
  }

  // Game loop effect
  useEffect(() => {
    if (gameState === "playing") {
      gameLoopRef.current = requestAnimationFrame(gameLoop)
    }

    return () => {
      if (gameLoopRef.current) {
        cancelAnimationFrame(gameLoopRef.current)
      }
    }
  }, [gameState, gameLoop])

  return (
    <div className="flex flex-col items-center gap-4">
      <Card className="p-6 bg-white/90 backdrop-blur-sm">
        <h1 className="text-3xl font-bold text-center mb-4 text-gray-800">Sky Fighter</h1>

        {gameState === "menu" && (
          <div className="text-center space-y-4">
            <p className="text-gray-600">Use arrow keys to move, spacebar to shoot!</p>
            <Button onClick={startGame} size="lg">
              Start Game
            </Button>
            {highScore > 0 && <p className="text-sm text-gray-500">High Score: {highScore}</p>}
          </div>
        )}

        {gameState === "gameOver" && (
          <div className="text-center space-y-4">
            <h2 className="text-2xl font-bold text-red-600">Game Over!</h2>
            <p className="text-gray-600">Final Score: {score}</p>
            {score === highScore && score > 0 && <p className="text-green-600 font-semibold">New High Score! 🎉</p>}
            <Button onClick={startGame} size="lg">
              Play Again
            </Button>
          </div>
        )}
      </Card>

      <canvas
        ref={canvasRef}
        width={800}
        height={600}
        className="border-4 border-white rounded-lg shadow-2xl bg-gradient-to-b from-sky-300 to-sky-500"
        style={{ display: gameState === "playing" ? "block" : "none" }}
      />

      {gameState === "playing" && (
        <div className="text-white text-center">
          <p className="text-sm">Arrow keys: Move | Spacebar: Shoot</p>
        </div>
      )}
    </div>
  )
}
