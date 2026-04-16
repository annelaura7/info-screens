const TimerDisplay = ({ timer, formatTime }) => {
  return (
    <div>
      <strong>Timer:</strong> {formatTime(timer)}
    </div>
  );
};

export default TimerDisplay;