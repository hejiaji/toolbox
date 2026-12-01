import React from 'react';
import { getRoleByKey } from '../constants/roles';
import { Disclosure } from './NightfallMotion';

const percentage = (rate) => `${(rate * 100).toFixed(1).replace(/\.0$/, '')}%`;

function RolePerformance({ role, customRoles }) {
  const name = getRoleByKey(role.roleKey, customRoles)?.name || role.roleKey;

  return (
    <div className="nf-role-row">
      <span>{name}</span>
      <span className="nf-track" aria-hidden="true">
        <span className="nf-bar" style={{ width: `${role.winRate * 100}%` }} />
      </span>
      <span className="nf-role-value">
        {percentage(role.winRate)}
        <small>{role.wins} 胜 / {role.played} 局</small>
      </span>
    </div>
  );
}

function ModePerformance({ label, games, wins, rate }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{games > 0 ? percentage(rate) : '—'}</strong>
      <small>{games > 0 ? `${wins} 胜 / ${games} 局` : '尚未参与'}</small>
    </div>
  );
}

export default function NightfallPlayerDetail({ detail, customRoles = [] }) {
  if (!detail) {
    return <p className="nf-muted">选择一位玩家查看表现。</p>;
  }

  const primaryRoles = detail.roleWinRates.slice(0, 3);
  const otherRoles = detail.roleWinRates.slice(3);

  return (
    <>
      <div className="nf-detail-head">
        <span className="nf-avatar" aria-hidden="true">
          {Array.from(detail.name.trim())[0]?.toLocaleUpperCase()}
        </span>
        <div className="nf-detail-name">
          <h3>{detail.name}</h3>
          <span className="nf-muted">
            {detail.gamesPlayed} 局 · {detail.wins} 胜 {detail.losses} 负
          </span>
        </div>
        <div className="nf-detail-rate">
          {percentage(detail.winRate)}
          <small>总胜率</small>
        </div>
      </div>

      <div className="nf-detail-stats">
        <div>
          <span>MVP</span>
          <strong>{detail.mvpCount}</strong>
          <small>获选率 {percentage(detail.mvpRate)}</small>
        </div>
        <div>
          <span>最佳连胜</span>
          <strong>{detail.streak.best}</strong>
          <small>当前 {detail.streak.current} 连胜</small>
        </div>
        <div>
          <span>背锅侠</span>
          <strong>{detail.scapegoatCount}</strong>
          <small>获选率 {percentage(detail.scapegoatRate)}</small>
        </div>
      </div>

      <div className="nf-factions">
        <div>
          <span>狼人阵营</span>{' '}
          <strong>{detail.wolfSideGames ? percentage(detail.wolfSideWinRate) : '—'}</strong>
          <small>{detail.wolfSideWins} 胜 / {detail.wolfSideGames} 局</small>
        </div>
        <div>
          <span>好人阵营</span>{' '}
          <strong>{detail.villageSideGames ? percentage(detail.villageSideWinRate) : '—'}</strong>
          <small>{detail.villageSideWins} 胜 / {detail.villageSideGames} 局</small>
        </div>
      </div>

      {detail.recentForm.length > 0 && (
        <section aria-label="最近对局结果">
          <div className="nf-detail-label">
            <span>最近 {detail.recentForm.length} 局</span>
            <span className="nf-muted">早 → 近</span>
          </div>
          <div className="nf-form-strip">
            {detail.recentForm.map((result, index) => (
              <span key={index} className={result === 'L' ? 'is-loss' : ''}>
                {result === 'W' ? '胜' : '负'}
              </span>
            ))}
          </div>
        </section>
      )}

      {primaryRoles.length > 0 && (
        <section aria-label="常用角色表现">
          <div className="nf-detail-label">
            <span>常用角色</span>
            <span className="nf-muted">胜率 / 出场</span>
          </div>
          {primaryRoles.map((role) => (
            <RolePerformance key={role.roleKey} role={role} customRoles={customRoles} />
          ))}
        </section>
      )}

      <Disclosure
        key={detail.name}
        id={`nf-player-extra-${encodeURIComponent(detail.name)}`}
        label="更多表现 · 模式与队友"
      >
        {otherRoles.length > 0 && (
          <section aria-label="其他角色表现">
            <div className="nf-detail-label"><span>其他角色</span></div>
            {otherRoles.map((role) => (
              <RolePerformance key={role.roleKey} role={role} customRoles={customRoles} />
            ))}
          </section>
        )}

        <section aria-label="游戏模式表现">
          <div className="nf-detail-label"><span>模式表现</span></div>
          <div className="nf-mode-grid">
            <ModePerformance
              label="标准模式"
              games={detail.standardGames}
              wins={detail.standardWins}
              rate={detail.standardWinRate}
            />
            <ModePerformance
              label="双身份模式"
              games={detail.doubleIdGames}
              wins={detail.doubleIdWins}
              rate={detail.doubleIdWinRate}
            />
          </div>
        </section>

        {detail.partners.length > 0 && (
          <section aria-label="常见队友">
            <div className="nf-detail-label"><span>常见队友</span></div>
            <ul className="nf-partners">
              {detail.partners.map((partner) => (
                <li key={partner.name}>
                  <strong>{partner.name}</strong>
                  <small>
                    同场 {partner.gamesPlayed} 局
                    {partner.sameSide > 0
                      ? ` · 同阵营 ${partner.sameSide} 局，${percentage(partner.sameSideWinRate)} 胜率`
                      : ' · 尚未同阵营'}
                  </small>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Disclosure>
    </>
  );
}
