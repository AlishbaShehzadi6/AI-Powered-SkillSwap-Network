import "./Leaderboard.css";
import React, { useState, useEffect } from "react";
import { useSettingContext } from "../../context/SettingContext";

const players = [
  { 
    name: "Kashif", 
    rank: "1", 
    points: "2000", 
    hoursSpent: "112", 
    achievements: "8", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Sameeer", 
    rank: "2", 
    points: "1950", 
    hoursSpent: "110", 
    achievements: "7", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Gulfam", 
    rank: "3", 
    points: "1900", 
    hoursSpent: "108", 
    achievements: "6", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Atta", 
    rank: "4", 
    points: "1850", 
    hoursSpent: "105", 
    achievements: "5", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Faizan", 
    rank: "5", 
    points: "1800", 
    hoursSpent: "100", 
    achievements: "4", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Talha", 
    rank: "6", 
    points: "1750", 
    hoursSpent: "95", 
    achievements: "3", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Wajahat", 
    rank: "7", 
    points: "1700", 
    hoursSpent: "90", 
    achievements: "2", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Ahmad", 
    rank: "8", 
    points: "1650", 
    hoursSpent: "85", 
    achievements: "1", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Bajwa", 
    rank: "9", 
    points: "1600", 
    hoursSpent: "80", 
    achievements: "1", 
    image: "https://via.placeholder.com/40"
  },
  { 
    name: "Alishba", 
    rank: "10", 
    points: "1550", 
    hoursSpent: "75", 
    achievements: "1", 
    image: "https://via.placeholder.com/40"
  }
];

const Trophy = () => <span className="trophy">🏆</span>;

const Card = ({ children, className }) => (
  <div className={`card ${className}`}>{children}</div>
);

const Leaderboard = () => {
  const [view, setView] = useState('all-time');
  const { changeActiveLink } = useSettingContext();

  useEffect(() => {
    changeActiveLink('Leaderboard');
  }, []);

  const handleViewChange = (viewType) => {
    setView(viewType);
  };

  return (
    <div className="leaderboard-container">
      <main className="leaderboard-content">
        <h1 className="title">Leaderboard</h1>
        <p className="subtitle">Top Students</p>

        <div className="grid">
          {players.slice(0, 3).map((player, index) => (
            <Card key={index} className="player-card">
              <div className="player-info">
                <img src={player.image} className="avatar-img" />
                <h2 className="player-name">{player.name}</h2>
                <p className="player-rank">Rank: {player.rank}</p>
              </div>
              <Trophy />
            </Card>
          ))}
        </div>

        <div className="view-buttons">
          <button className={`view-button ${view === 'all-time' ? 'active' : ''}`} onClick={() => handleViewChange('all-time')}>All Time</button>
          <button className={`view-button ${view === 'monthly' ? 'active' : ''}`} onClick={() => handleViewChange('monthly')}>Monthly</button>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Rank</th>
              <th>Student</th>
              <th>Points</th>
              <th>No. of Achievements</th>
              <th>Time Spent (hrs)</th>
            </tr>
          </thead>
          <tbody>
           
            {players.map((player, index) => (
              <tr key={index}>
                <td>{player.rank}</td>
                <td>
                  <div className="player-info">
                    <img src={player.image} className="avatar-img" />
                    {player.name}
                  </div>
                </td>
                <td>{player.points}</td>
                <td>{player.achievements}</td>
                <td>{player.hoursSpent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </div>
  );
};

export default Leaderboard;
