function Header({ tabAktif, onGantiTab, user, onLogout }) {
  const tabs = [
    { key: "bahan", label: "Bahan" },
    { key: "menu", label: "Menu" },
    { key: "restock", label: "Restock Bahan" },
    { key: "inspirasi", label: "Inspirasi Menu" },
  ];

  return (
    <header className="header">
      <div className="header-top">
        <h1>BrewIT</h1>
        {user && (
          <div className="header-user">
            <span>{user.nama || user.email}</span>
            <button type="button" className="btn-logout" onClick={onLogout}>
              Logout
            </button>
          </div>
        )}
      </div>
      <nav className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={tab.key === tabAktif ? "tab tab-aktif" : "tab"}
            onClick={() => onGantiTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </header>
  );
}

export default Header;
