"""Constraint-aware assignment and minimum-disruption repair.

Hungarian algorithm: minimum-cost perfect matching in O(n^3).
"""
import secrets

class ImpossibleMatch(ValueError):
    pass

def match_people(people, exclusions=(), previous=None, purchased=(), repair=False):
    people = list(dict.fromkeys(people))
    n = len(people)
    if n < 2:
        raise ImpossibleMatch("At least two participants are required.")
    if n > 60:
        raise ImpossibleMatch("This prototype supports up to 60 participants.")
    receivers = people.copy()
    secrets.SystemRandom().shuffle(receivers)
    blocked = {tuple(pair) for pair in exclusions}
    previous = previous or {}
    purchased = set(purchased)
    impossible = 10**9
    # Purchased changes dominate all other assignment changes.
    cost = [[impossible if a == b or (a,b) in blocked else
             (0 if not repair or previous.get(a)==b else (n+1 if a in purchased else 1))
             for b in receivers] for a in people]
    # Hungarian potentials; columns hold their assigned row.
    u, v, p, way = [0]*(n+1), [0]*(n+1), [0]*(n+1), [0]*(n+1)
    for i in range(1,n+1):
        p[0], j0 = i, 0
        mins, used = [impossible*2]*(n+1), [False]*(n+1)
        while True:
            used[j0] = True
            i0, delta, j1 = p[j0], impossible*2, 0
            for j in range(1,n+1):
                if used[j]: continue
                cur = cost[i0-1][j-1] - u[i0] - v[j]
                if cur < mins[j]:
                    mins[j], way[j] = cur, j0
                if mins[j] < delta: delta, j1 = mins[j], j
            for j in range(n+1):
                if used[j]: u[p[j]] += delta; v[j] -= delta
                else: mins[j] -= delta
            j0 = j1
            if p[j0] == 0: break
        while True:
            j1 = way[j0]
            p[j0] = p[j1]
            j0 = j1
            if not j0: break
    if any(cost[p[j]-1][j-1] >= impossible for j in range(1,n+1)):
        raise ImpossibleMatch("These exclusions leave no valid complete exchange. Relax a restriction or invite more people.")
    return {people[p[j]-1]: receivers[j-1] for j in range(1,n+1)}
